from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app import models
from app.utils.auth import get_current_user

router = APIRouter()

@router.get("/")
def get_alerts(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(models.Alert).filter(models.Alert.user_id == current_user.id)\
             .order_by(models.Alert.created_at.desc()).limit(20).all()

@router.get("/check-spike")
def check_spike(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    bills = db.query(models.Bill).filter(models.Bill.user_id == current_user.id)\
              .order_by(models.Bill.id.desc()).all()
    if len(bills) < 2:
        return {"spike": False}
    avg = sum(b.units_consumed for b in bills[1:]) / len(bills[1:])
    latest = bills[0].units_consumed
    if latest > avg * 1.20:
        pct = round((latest - avg) / avg * 100)
        msg = f"Your latest bill shows {latest} units — {pct}% above your average of {round(avg)} units. Check if AC or geyser usage increased."
        alert = models.Alert(user_id=current_user.id, message=msg, alert_type="spike")
        db.add(alert); db.commit()
        return {"spike": True, "message": msg, "percentage": pct}
    return {"spike": False}

@router.patch("/{alert_id}/read")
def mark_read(alert_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    alert = db.query(models.Alert).filter(models.Alert.id == alert_id, models.Alert.user_id == current_user.id).first()
    if alert:
        alert.is_read = True; db.commit()
    return {"ok": True}
