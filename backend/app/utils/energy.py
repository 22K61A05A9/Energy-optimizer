# BEE (Bureau of Energy Efficiency) annual kWh consumption by star rating
BEE_CONSUMPTION = {
    "Refrigerator":    {1:550, 2:450, 3:350, 4:270, 5:200},
    "Air Conditioner": {1:1600,2:1400,3:1200,4:1000,5:800},
    "Washing Machine": {1:350, 2:290, 3:230, 4:180, 5:140},
    "Water Heater":    {1:900, 2:750, 3:600, 4:480, 5:380},
    "Television":      {1:250, 2:200, 3:160, 4:120, 5:90},
    "Ceiling Fan":     {1:120, 2:100, 3:80,  4:65,  5:50},
}

SOLAR_IRRADIANCE = {
    "hyderabad":5.5,"bangalore":5.2,"chennai":5.4,"mumbai":4.8,
    "delhi":5.0,"kolkata":4.5,"pune":5.3,"ahmedabad":5.6,
    "jaipur":5.7,"lucknow":4.9,"secunderabad":5.5,"warangal":5.4,
    "default":5.0,
}

UPGRADE_COST = {
    "Refrigerator":25000,"Air Conditioner":45000,
    "Washing Machine":30000,"Water Heater":8000,
    "Television":20000,"Ceiling Fan":3000,
}

def calc_monthly_kwh(wattage: float, daily_hours: float, quantity: int = 1) -> float:
    return round((wattage * daily_hours * 30 * quantity) / 1000, 2)

def get_upgrade_savings(name: str, current_star: int, target_star: int = 5, tariff: float = 6.0) -> dict:
    if name not in BEE_CONSUMPTION:
        return {"savings_monthly": 0, "payback_years": 0, "current_annual_kwh": 0, "target_annual_kwh": 0}
    data = BEE_CONSUMPTION[name]
    cur = data.get(current_star, 0)
    tgt = data.get(target_star, 0)
    monthly_saving = round((cur - tgt) / 12 * tariff, 2)
    annual_saving = monthly_saving * 12
    cost = UPGRADE_COST.get(name, 20000)
    payback = round(cost / annual_saving, 1) if annual_saving > 0 else 0
    return {
        "savings_monthly": monthly_saving,
        "savings_annual": annual_saving,
        "payback_years": payback,
        "current_annual_kwh": cur,
        "target_annual_kwh": tgt,
    }

def get_solar_feasibility(city: str, monthly_units: float, tariff: float = 6.0) -> dict:
    irr = SOLAR_IRRADIANCE.get((city or "").lower(), SOLAR_IRRADIANCE["default"])
    required_kw = round((monthly_units / 30) / (irr * 0.8), 2)
    install_cost = round(required_kw * 60000)
    monthly_savings = round(monthly_units * tariff * 0.9)
    payback = round(install_cost / (monthly_savings * 12), 1) if monthly_savings > 0 else 0
    return {
        "required_kw": required_kw,
        "install_cost": install_cost,
        "monthly_savings": monthly_savings,
        "payback_years": payback,
        "feasible": payback < 8,
    }

def compute_bill_breakdown(appliances: list, tariff: float) -> list:
    rows = []
    for a in appliances:
        kwh = calc_monthly_kwh(a.wattage, a.daily_hours, a.quantity)
        cost = round(kwh * tariff, 2)
        rows.append({"name": a.name, "monthly_kwh": kwh, "monthly_cost": cost, "percentage": 0})
    total = sum(r["monthly_cost"] for r in rows)
    for r in rows:
        r["percentage"] = round(r["monthly_cost"] / total * 100, 1) if total > 0 else 0
    return sorted(rows, key=lambda x: x["monthly_cost"], reverse=True)
