from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import json
from app.database import get_db
from app import models, schemas
from app.utils.auth import get_current_user
from app.utils.energy import get_upgrade_savings, get_solar_feasibility, calc_monthly_kwh
from app.config import settings

router = APIRouter()

def build_prompt(user, bills, appliances) -> str:
    bill_lines = "\n".join(
        f"  {b.month}/{b.year}: {b.units_consumed} units, Rs.{b.total_amount} (Rs.{b.tariff_rate}/unit)"
        for b in bills[-6:]
    )
    app_lines = "\n".join(
        f"  {a.name} ({a.brand or 'unknown'}): {a.star_rating or '?'}-star, {a.wattage}W, {a.daily_hours}h/day, qty:{a.quantity}, age:{a.age_years}yrs"
        for a in appliances
    ) or "  None listed"
    tariff = bills[-1].tariff_rate if bills else 6.0
    avg = sum(b.units_consumed for b in bills) / len(bills) if bills else 0

    return f"""You are an expert energy efficiency consultant for Indian households.

USER: {user.name}, {user.city or 'unknown'}, {user.state or 'India'} | Board: {user.discom or 'unknown'}
BILLS:
{bill_lines}
Average: {round(avg,1)} units/month | Tariff: Rs.{tariff}/unit

APPLIANCES:
{app_lines}

Generate 6 personalised energy-saving recommendations. For each:
- Calculate exact Rs. savings using the tariff above
- Formula: kWh = (watts x hours x 30) / 1000, cost = kWh x tariff
- For appliances 3-star or below: compare with 5-star BEE data
- Keep message under 60 words

Return ONLY a JSON array, no markdown, no explanation:
[
  {{
    "rec_type": "upgrade",
    "title": "Short title under 60 chars",
    "message": "Specific advice with Rs. savings.",
    "savings_monthly": 200.0,
    "priority": 1,
    "appliance_name": "Appliance name or null"
  }}
]
rec_type must be one of: upgrade, behaviour, schedule, solar, replacement
priority: 1=high, 2=medium, 3=low. Sort by savings_monthly descending."""


def call_gemini(prompt: str) -> list:
    """Google Gemini 2.0 Flash - Free, 1500 req/day"""
    from google import genai
    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents=prompt,
    )
    text = response.text.strip()
    # Strip markdown fences if present
    if "```" in text:
        parts = text.split("```")
        text = parts[1] if len(parts) > 1 else parts[0]
        if text.startswith("json"):
            text = text[4:]
    return json.loads(text.strip())


def call_groq(prompt: str) -> list:
    """Groq Llama 3.3 70B - Free fallback, 14400 req/day"""
    from groq import Groq
    client = Groq(api_key=settings.GROQ_API_KEY)
    resp = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": "You are an energy efficiency expert. Respond with valid JSON array only. No markdown, no explanation."},
            {"role": "user", "content": prompt}
        ],
        temperature=0.2,
        max_tokens=2000,
    )
    text = resp.choices[0].message.content.strip()
    if "```" in text:
        parts = text.split("```")
        text = parts[1] if len(parts) > 1 else parts[0]
        if text.startswith("json"):
            text = text[4:]
    return json.loads(text.strip())


def rule_based(user, bills, appliances) -> list:
    """Always-available offline fallback using BEE data"""
    recs = []
    tariff = bills[-1].tariff_rate if bills else 6.0

    for a in appliances:
        if a.star_rating and a.star_rating <= 3 and a.name in ["Refrigerator", "Air Conditioner", "Washing Machine", "Water Heater"]:
            s = get_upgrade_savings(a.name, a.star_rating, 5, tariff)
            if s["savings_monthly"] > 0:
                recs.append({
                    "rec_type": "upgrade",
                    "title": f"Upgrade {a.star_rating}-star {a.name} to 5-star",
                    "message": f"Your {a.name} uses {s['current_annual_kwh']//12} kWh/month. A 5-star model uses {s['target_annual_kwh']//12} kWh/month. Save Rs.{s['savings_monthly']:.0f}/month. Payback in {s['payback_years']} years.",
                    "savings_monthly": s["savings_monthly"],
                    "priority": 1,
                    "appliance_name": a.name,
                })

        if a.name == "Air Conditioner" and a.daily_hours > 8:
            saving = round((a.daily_hours - 8) * a.wattage / 1000 * 30 * tariff)
            recs.append({
                "rec_type": "behaviour",
                "title": f"Reduce AC from {a.daily_hours}h to 8h/day",
                "message": f"Running AC {a.daily_hours}h/day costs Rs.{round(a.daily_hours*a.wattage/1000*30*tariff)}/month. Reducing to 8h saves Rs.{saving}/month. Set 26 degrees C for extra 6% saving.",
                "savings_monthly": saving,
                "priority": 1,
                "appliance_name": "Air Conditioner",
            })

        if a.age_years and a.age_years >= 10:
            extra = round(calc_monthly_kwh(a.wattage, a.daily_hours) * tariff * 0.25)
            if extra > 0:
                recs.append({
                    "rec_type": "replacement",
                    "title": f"Replace {int(a.age_years)}-year-old {a.name}",
                    "message": f"Appliances over 10 years lose 20-30% efficiency. Your old {a.name} costs Rs.{extra}/month extra vs a new model.",
                    "savings_monthly": extra,
                    "priority": 2,
                    "appliance_name": a.name,
                })

        if a.name == "Water Heater" and a.daily_hours > 1:
            saving = round(a.wattage / 1000 * (a.daily_hours - 0.75) * 30 * tariff)
            recs.append({
                "rec_type": "schedule",
                "title": "Use water heater on a 45-min timer",
                "message": f"Set geyser timer to 45 min instead of {a.daily_hours}h. Saves Rs.{saving}/month. Use before 7am or after 10pm to avoid peak charges.",
                "savings_monthly": saving,
                "priority": 2,
                "appliance_name": "Water Heater",
            })

    if bills:
        avg_units = sum(b.units_consumed for b in bills) / len(bills)
        sol = get_solar_feasibility(user.city or "hyderabad", avg_units, tariff)
        if sol["feasible"]:
            recs.append({
                "rec_type": "solar",
                "title": f"Install {sol['required_kw']}kW rooftop solar system",
                "message": f"A {sol['required_kw']}kW system costs Rs.{sol['install_cost']:,} and saves Rs.{sol['monthly_savings']}/month. Payback in {sol['payback_years']} years. PM Surya Ghar subsidy available.",
                "savings_monthly": sol["monthly_savings"],
                "priority": 2,
                "appliance_name": None,
            })

    # Always add general tips
    recs += [
        {"rec_type": "behaviour", "title": "Unplug standby devices at night", "message": "TVs, chargers, set-top boxes on standby add 5-10% to your bill. Use a power strip and switch off at night. Saves Rs.100-150/month.", "savings_monthly": 120, "priority": 3, "appliance_name": None},
        {"rec_type": "behaviour", "title": "Switch all bulbs to LED", "message": "A 9W LED replaces 60W incandescent. Switching 10 bulbs to LED saves Rs.200/month on lighting alone.", "savings_monthly": 150, "priority": 3, "appliance_name": None},
        {"rec_type": "schedule", "title": "Run heavy appliances in off-peak hours", "message": "Run washing machine after 10pm. Many DISCOMs charge less off-peak. Saves Rs.80-100/month depending on your tariff.", "savings_monthly": 90, "priority": 3, "appliance_name": None},
    ]

    return sorted(recs, key=lambda x: x["savings_monthly"], reverse=True)[:8]


@router.post("/generate", response_model=List[schemas.RecommendationOut])
def generate(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    bills = db.query(models.Bill).filter(models.Bill.user_id == current_user.id).order_by(models.Bill.year, models.Bill.month).all()
    appliances = db.query(models.Appliance).filter(models.Appliance.user_id == current_user.id, models.Appliance.is_active == True).all()

    if not bills:
        raise HTTPException(status_code=400, detail="Please add at least one electricity bill first.")

    # Clear old recommendations
    db.query(models.Recommendation).filter(models.Recommendation.user_id == current_user.id).delete()
    db.commit()

    recs_data = []
    prompt = build_prompt(current_user, bills, appliances)

    # Try Gemini first
    if settings.GEMINI_API_KEY:
        try:
            recs_data = call_gemini(prompt)
            print(f"✅ Gemini generated {len(recs_data)} recommendations")
        except Exception as e:
            print(f"⚠️  Gemini failed: {e}")

    # Fallback to Groq
    if not recs_data and settings.GROQ_API_KEY:
        try:
            recs_data = call_groq(prompt)
            print(f"✅ Groq generated {len(recs_data)} recommendations")
        except Exception as e:
            print(f"⚠️  Groq failed: {e}")

    # Final fallback: rule-based
    if not recs_data:
        recs_data = rule_based(current_user, bills, appliances)
        print(f"✅ Rule-based generated {len(recs_data)} recommendations")

    # Save to DB
    saved = []
    for r in recs_data:
        try:
            rec = models.Recommendation(
                user_id=current_user.id,
                bill_id=bills[-1].id,
                rec_type=r.get("rec_type", "behaviour"),
                title=str(r.get("title", ""))[:199],
                message=str(r.get("message", "")),
                savings_monthly=float(r.get("savings_monthly", 0)),
                priority=int(r.get("priority", 3)),
                appliance_name=r.get("appliance_name"),
            )
            db.add(rec)
            db.commit()
            db.refresh(rec)
            saved.append(rec)
        except Exception as e:
            db.rollback()
            print(f"Error saving recommendation: {e}")

    return saved


@router.get("/", response_model=List[schemas.RecommendationOut])
def get_all(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(models.Recommendation).filter(
        models.Recommendation.user_id == current_user.id
    ).order_by(models.Recommendation.priority, models.Recommendation.savings_monthly.desc()).all()


@router.patch("/{rid}/follow")
def toggle_follow(rid: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    rec = db.query(models.Recommendation).filter(
        models.Recommendation.id == rid,
        models.Recommendation.user_id == current_user.id
    ).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Not found")
    rec.is_followed = not rec.is_followed
    db.commit()
    return {"is_followed": rec.is_followed}
