from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    city: Optional[str] = None
    state: Optional[str] = None
    discom: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: str
    city: Optional[str] = None
    state: Optional[str] = None
    discom: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut

class BillCreate(BaseModel):
    month: str
    year: int
    units_consumed: float
    total_amount: float
    tariff_rate: Optional[float] = None

class BillOut(BaseModel):
    id: int
    month: str
    year: int
    units_consumed: float
    total_amount: float
    tariff_rate: Optional[float] = None
    created_at: datetime
    class Config:
        from_attributes = True

class ApplianceCreate(BaseModel):
    name: str
    brand: Optional[str] = None
    star_rating: Optional[int] = None
    wattage: float
    daily_hours: float
    quantity: int = 1
    age_years: float = 0

class ApplianceOut(BaseModel):
    id: int
    name: str
    brand: Optional[str] = None
    star_rating: Optional[int] = None
    wattage: float
    daily_hours: float
    quantity: int
    age_years: float
    monthly_kwh: Optional[float] = None
    class Config:
        from_attributes = True

class RecommendationOut(BaseModel):
    id: int
    rec_type: str
    title: str
    message: str
    savings_monthly: float
    priority: int
    appliance_name: Optional[str] = None
    is_followed: bool
    created_at: datetime
    class Config:
        from_attributes = True

class ChatMessage(BaseModel):
    message: str

class ChatResponse(BaseModel):
    reply: str

class CommunityTipCreate(BaseModel):
    tip: str
    savings_claimed: Optional[float] = None

class CommunityTipOut(BaseModel):
    id: int
    tip: str
    likes: int
    city: Optional[str] = None
    savings_claimed: Optional[float] = None
    created_at: datetime
    user_name: Optional[str] = None
    class Config:
        from_attributes = True

class DashboardStats(BaseModel):
    total_bills: int
    avg_monthly_units: float
    avg_monthly_amount: float
    total_potential_savings: float
    followed_recommendations: int
    total_recommendations: int
    last_bill_amount: Optional[float] = None
    last_bill_units: Optional[float] = None
    trend: str
