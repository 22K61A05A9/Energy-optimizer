from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.database import engine, Base
from app.routers import auth, bills, appliances, recommendations, chatbot, alerts, community

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(title="EnergyIQ API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,            prefix="/api/auth",            tags=["Auth"])
app.include_router(bills.router,           prefix="/api/bills",           tags=["Bills"])
app.include_router(appliances.router,      prefix="/api/appliances",      tags=["Appliances"])
app.include_router(recommendations.router, prefix="/api/recommendations", tags=["Recommendations"])
app.include_router(chatbot.router,         prefix="/api/chatbot",         tags=["Chatbot"])
app.include_router(alerts.router,          prefix="/api/alerts",          tags=["Alerts"])
app.include_router(community.router,       prefix="/api/community",       tags=["Community"])

@app.get("/")
def root():
    return {"message": "EnergyIQ API is running", "docs": "/docs"}

@app.get("/health")
def health():
    return {"status": "ok"}
