from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas
from app.utils.auth import get_current_user

router = APIRouter()

@router.get("/", response_model=List[schemas.CommunityTipOut])
def get_tips(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    tips = db.query(models.CommunityTip).order_by(models.CommunityTip.likes.desc()).limit(50).all()
    result = []
    for t in tips:
        out = schemas.CommunityTipOut.from_orm(t)
        out.user_name = t.user.name if t.user else "Anonymous"
        result.append(out)
    return result

@router.post("/", response_model=schemas.CommunityTipOut)
def post_tip(data: schemas.CommunityTipCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    tip = models.CommunityTip(user_id=current_user.id, tip=data.tip,
                               savings_claimed=data.savings_claimed, city=current_user.city)
    db.add(tip); db.commit(); db.refresh(tip)
    out = schemas.CommunityTipOut.from_orm(tip)
    out.user_name = current_user.name
    return out

@router.post("/{tip_id}/like")
def like(tip_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    tip = db.query(models.CommunityTip).filter(models.CommunityTip.id == tip_id).first()
    if tip:
        tip.likes += 1; db.commit()
    return {"likes": tip.likes if tip else 0}

@router.get("/leaderboard")
def leaderboard(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    users = db.query(models.User).all()
    leaders = []
    for u in users:
        sorted_bills = sorted(u.bills, key=lambda b: (b.year, b.month))
        if len(sorted_bills) >= 2:
            prev = sorted_bills[-2].units_consumed
            last = sorted_bills[-1].units_consumed
            if prev > 0:
                reduction = (prev - last) / prev * 100
                if reduction > 0:
                    leaders.append({"name": u.name, "city": u.city, "reduction_pct": round(reduction, 1)})
    return sorted(leaders, key=lambda x: x["reduction_pct"], reverse=True)[:10]
