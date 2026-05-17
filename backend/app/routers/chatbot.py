from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.utils.auth import get_current_user
from app.config import settings

router = APIRouter()

def build_context(user, bills, appliances, recs) -> str:
    bill_str = ", ".join(f"{b.month}/{b.year}:{b.units_consumed}u Rs.{b.total_amount}" for b in bills[-3:]) or "none added yet"
    app_str = ", ".join(f"{a.name}({a.star_rating}star {a.wattage}W {a.daily_hours}h/day)" for a in appliances) or "none added yet"
    rec_str = ", ".join(f"{r.title}(saves Rs.{r.savings_monthly:.0f}/mo)" for r in recs[:4]) or "not generated yet"
    tariff = bills[-1].tariff_rate if bills else 6.0
    return f"""You are a friendly energy efficiency assistant for Indian households. Help reduce electricity bills.

User: {user.name}, {user.city or 'India'} | Board: {user.discom or 'unknown'} | Tariff: Rs.{tariff}/unit
Recent bills: {bill_str}
Appliances: {app_str}
Top recommendations: {rec_str}

Rules:
- Answer in 2-4 sentences max, conversational tone
- Use Rs. for currency
- Use user's actual data above when calculating
- If no data yet, ask them to add bills and appliances first
- Be specific and helpful"""


def ask_gemini(system_ctx: str, message: str) -> str:
    from google import genai
    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    combined = f"{system_ctx}\n\nUser question: {message}"
    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents=combined,
    )
    return response.text.strip()


def ask_groq(system_ctx: str, message: str) -> str:
    from groq import Groq
    client = Groq(api_key=settings.GROQ_API_KEY)
    resp = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": system_ctx},
            {"role": "user", "content": message}
        ],
        max_tokens=300,
        temperature=0.5,
    )
    return resp.choices[0].message.content.strip()


@router.post("/", response_model=schemas.ChatResponse)
def chat(body: schemas.ChatMessage, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    bills = db.query(models.Bill).filter(models.Bill.user_id == current_user.id).all()
    appliances = db.query(models.Appliance).filter(models.Appliance.user_id == current_user.id, models.Appliance.is_active == True).all()
    recs = db.query(models.Recommendation).filter(models.Recommendation.user_id == current_user.id).all()
    context = build_context(current_user, bills, appliances, recs)

    reply = None
    if settings.GEMINI_API_KEY:
        try:
            reply = ask_gemini(context, body.message)
        except Exception as e:
            print(f"Gemini chat error: {e}")

    if not reply and settings.GROQ_API_KEY:
        try:
            reply = ask_groq(context, body.message)
        except Exception as e:
            print(f"Groq chat error: {e}")

    if not reply:
        reply = "I need a valid API key to answer. Please check your GEMINI_API_KEY or GROQ_API_KEY in the backend .env file."

    return {"reply": reply}
