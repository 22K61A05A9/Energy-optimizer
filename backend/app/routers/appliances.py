from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app import models, schemas
from app.utils.auth import get_current_user
from app.utils.energy import calc_monthly_kwh

router = APIRouter()

WATTAGE_PRESETS = {
    "Air Conditioner":  {1:2000,2:1800,3:1600,4:1400,5:1200},
    "Refrigerator":     {1:200,2:170,3:140,4:110,5:85},
    "Washing Machine":  {1:800,2:700,3:600,4:500,5:400},
    "Television":       {1:150,2:120,3:100,4:80,5:60},
    "Water Heater":     {1:3000,2:2500,3:2000,4:1600,5:1200},
    "Ceiling Fan":      {1:75,2:65,3:55,4:45,5:35},
    "LED Bulb":         {3:9},
    "Microwave":        {3:1200},
    "Iron":             {3:1000},
    "Computer/Laptop":  {3:150},
    "Mixer/Grinder":    {3:750},
}

@router.get("/presets")
def get_presets():
    return WATTAGE_PRESETS

@router.post("/", response_model=schemas.ApplianceOut)
def add(data: schemas.ApplianceCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    a = models.Appliance(user_id=current_user.id, **data.dict())
    db.add(a); db.commit(); db.refresh(a)
    out = schemas.ApplianceOut.from_orm(a)
    out.monthly_kwh = calc_monthly_kwh(a.wattage, a.daily_hours, a.quantity)
    return out

@router.get("/", response_model=List[schemas.ApplianceOut])
def list_all(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    items = db.query(models.Appliance).filter(
        models.Appliance.user_id == current_user.id, models.Appliance.is_active == True).all()
    result = []
    for a in items:
        out = schemas.ApplianceOut.from_orm(a)
        out.monthly_kwh = calc_monthly_kwh(a.wattage, a.daily_hours, a.quantity)
        result.append(out)
    return result

@router.put("/{aid}", response_model=schemas.ApplianceOut)
def update(aid: int, data: schemas.ApplianceCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    a = db.query(models.Appliance).filter(models.Appliance.id == aid, models.Appliance.user_id == current_user.id).first()
    if not a: raise HTTPException(status_code=404, detail="Not found")
    for k, v in data.dict().items(): setattr(a, k, v)
    db.commit(); db.refresh(a)
    out = schemas.ApplianceOut.from_orm(a)
    out.monthly_kwh = calc_monthly_kwh(a.wattage, a.daily_hours, a.quantity)
    return out

@router.delete("/{aid}")
def delete(aid: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    a = db.query(models.Appliance).filter(models.Appliance.id == aid, models.Appliance.user_id == current_user.id).first()
    if not a: raise HTTPException(status_code=404, detail="Not found")
    a.is_active = False; db.commit()
    return {"message": "Removed"}
