from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import re, tempfile, os
from app.database import get_db
from app import models, schemas
from app.utils.auth import get_current_user
from app.utils.energy import compute_bill_breakdown

router = APIRouter()

def parse_pdf(file_bytes: bytes) -> dict:
    """Extract units and amount from a PDF electricity bill."""
    try:
        import fitz  # PyMuPDF
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp.write(file_bytes)
            tmp_path = tmp.name
        doc = fitz.open(tmp_path)
        text = "".join(page.get_text() for page in doc)
        doc.close()
        os.unlink(tmp_path)

        # Try to extract units consumed
        units = None
        for pattern in [
            r'(?:units\s+consumed|energy\s+consumed|units\s+used|kwh\s+consumed)[:\s]+([0-9]+\.?[0-9]*)',
            r'([0-9]+\.?[0-9]*)\s*(?:kwh|units)',
        ]:
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                val = float(m.group(1))
                if 10 <= val <= 10000:  # sanity check
                    units = val
                    break

        # Try to extract total amount
        amount = None
        for pattern in [
            r'(?:total\s+amount|net\s+payable|amount\s+payable|bill\s+amount|total\s+due)[:\s]+(?:rs\.?|inr|₹)?\s*([0-9,]+\.?[0-9]*)',
            r'(?:rs\.?|₹)\s*([0-9,]+\.?[0-9]*)',
        ]:
            m = re.search(pattern, text, re.IGNORECASE)
            if m:
                val = float(m.group(1).replace(",", ""))
                if 50 <= val <= 100000:  # sanity check
                    amount = val
                    break

        return {"raw_text": text[:2000], "units": units, "amount": amount}
    except Exception as e:
        print(f"[WARN] PDF parse error: {e}")
        return {"raw_text": "", "units": None, "amount": None}


@router.post("/manual", response_model=schemas.BillOut)
def add_manual_bill(
    data: schemas.BillCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if data.units_consumed <= 0:
        raise HTTPException(status_code=400, detail="Units consumed must be greater than 0")
    if data.total_amount <= 0:
        raise HTTPException(status_code=400, detail="Total amount must be greater than 0")

    tariff = data.tariff_rate if data.tariff_rate else round(data.total_amount / data.units_consumed, 4)
    bill = models.Bill(
        user_id=current_user.id,
        month=data.month,
        year=data.year,
        units_consumed=data.units_consumed,
        total_amount=data.total_amount,
        tariff_rate=tariff,
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill


@router.post("/upload", response_model=schemas.BillOut)
async def upload_bill(
    month: str = Form(...),
    year: int = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    contents = await file.read()
    parsed = parse_pdf(contents)

    units = parsed.get("units")
    amount = parsed.get("amount")

    if not units or not amount:
        raise HTTPException(
            status_code=400,
            detail="Could not automatically read units/amount from this PDF. Please use Manual Entry instead."
        )

    tariff = round(amount / units, 4)
    bill = models.Bill(
        user_id=current_user.id,
        month=month,
        year=year,
        units_consumed=units,
        total_amount=amount,
        tariff_rate=tariff,
        raw_text=parsed.get("raw_text", ""),
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill


@router.get("/", response_model=List[schemas.BillOut])
def get_bills(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return db.query(models.Bill)\
             .filter(models.Bill.user_id == current_user.id)\
             .order_by(models.Bill.year.desc(), models.Bill.id.desc())\
             .all()


@router.get("/dashboard", response_model=schemas.DashboardStats)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    bills = db.query(models.Bill).filter(models.Bill.user_id == current_user.id).all()
    recs = db.query(models.Recommendation).filter(models.Recommendation.user_id == current_user.id).all()

    if not bills:
        return schemas.DashboardStats(
            total_bills=0, avg_monthly_units=0.0, avg_monthly_amount=0.0,
            total_potential_savings=0.0, followed_recommendations=0,
            total_recommendations=0, trend="stable"
        )

    avg_units = sum(b.units_consumed for b in bills) / len(bills)
    avg_amount = sum(b.total_amount for b in bills) / len(bills)
    total_savings = sum(r.savings_monthly for r in recs)
    followed = sum(1 for r in recs if r.is_followed)

    sorted_bills = sorted(bills, key=lambda b: (b.year, b.month), reverse=True)
    last = sorted_bills[0]
    trend = "stable"
    if len(sorted_bills) >= 2:
        prev = sorted_bills[1]
        if last.total_amount > prev.total_amount * 1.10:
            trend = "up"
        elif last.total_amount < prev.total_amount * 0.90:
            trend = "down"

    return schemas.DashboardStats(
        total_bills=len(bills),
        avg_monthly_units=round(avg_units, 1),
        avg_monthly_amount=round(avg_amount, 2),
        total_potential_savings=round(total_savings, 2),
        followed_recommendations=followed,
        total_recommendations=len(recs),
        last_bill_amount=last.total_amount,
        last_bill_units=last.units_consumed,
        trend=trend,
    )


@router.get("/breakdown")
def get_breakdown(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    appliances = db.query(models.Appliance)\
                   .filter(models.Appliance.user_id == current_user.id,
                           models.Appliance.is_active == True).all()
    last_bill = db.query(models.Bill)\
                  .filter(models.Bill.user_id == current_user.id)\
                  .order_by(models.Bill.id.desc()).first()
    tariff = last_bill.tariff_rate if last_bill and last_bill.tariff_rate else 6.0
    return compute_bill_breakdown(appliances, tariff)


@router.delete("/{bill_id}")
def delete_bill(
    bill_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    bill = db.query(models.Bill)\
             .filter(models.Bill.id == bill_id,
                     models.Bill.user_id == current_user.id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    # Also delete related recommendations
    db.query(models.Recommendation)\
      .filter(models.Recommendation.bill_id == bill_id).delete()
    db.delete(bill)
    db.commit()
    return {"message": "Bill deleted successfully"}
