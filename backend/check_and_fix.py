"""
Run this FIRST to find all problems before starting the server.
Usage: python check_and_fix.py
"""
import sys, os, platform

print("=" * 55)
print("  EnergyIQ - Diagnostic Checker")
print("=" * 55)

# 1. Python version
print(f"\n[1] Python: {platform.python_version()} - ", end="")
print("OK" if sys.version_info >= (3, 10) else "ERROR: Need 3.10+")

# 2. Packages
print("\n[2] Required packages:")
missing = []
checks = [
    ("fastapi", "fastapi"),
    ("uvicorn", "uvicorn[standard]"),
    ("sqlalchemy", "sqlalchemy"),
    ("psycopg2", "psycopg2-binary"),
    ("pydantic", "pydantic"),
    ("pydantic_settings", "pydantic-settings"),
    ("jose", "python-jose[cryptography]"),
    ("passlib", "passlib[bcrypt]"),
    ("multipart", "python-multipart"),
    ("google.genai", "google-genai"),
    ("groq", "groq"),
]
for mod, pkg in checks:
    try:
        __import__(mod)
        print(f"    OK       {pkg}")
    except ImportError:
        print(f"    MISSING  {pkg}")
        missing.append(pkg)

if missing:
    print(f"\n    >>> pip install {' '.join(missing)}")

# 3. bcrypt
print("\n[3] bcrypt password hashing:")
try:
    from passlib.context import CryptContext
    ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    h = ctx.hash("testpassword123")
    assert ctx.verify("testpassword123", h)
    print("    OK - bcrypt works")
except Exception as e:
    print(f"    ERROR: {e}")
    print("    >>> pip install bcrypt==4.0.1")

# 4. .env file
print("\n[4] .env file:")
env_path = os.path.join(os.path.dirname(__file__), ".env")
if not os.path.exists(env_path):
    print("    ERROR: .env file missing!")
    print("    Create it with your DATABASE_URL, GEMINI_API_KEY, GROQ_API_KEY, JWT_SECRET")
else:
    # Read manually
    env_vars = {}
    with open(env_path) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env_vars[k.strip()] = v.strip()
    for key in ["DATABASE_URL", "GEMINI_API_KEY", "GROQ_API_KEY", "JWT_SECRET"]:
        val = env_vars.get(key, "")
        status = "SET   " if val else "MISSING"
        preview = val[:30] + "..." if len(val) > 30 else val
        print(f"    {status}  {key}: {preview}")

# 5. PostgreSQL connection
print("\n[5] PostgreSQL connection:")
try:
    import psycopg2
    from urllib.parse import urlparse, unquote
    db_url = env_vars.get("DATABASE_URL", "") if "env_vars" in dir() else ""
    if db_url:
        parsed = urlparse(db_url)
        password = unquote(parsed.password or "")
        conn = psycopg2.connect(
            host=parsed.hostname or "localhost",
            port=parsed.port or 5432,
            user=parsed.username or "postgres",
            password=password,
            database=parsed.path.lstrip("/"),
        )
        conn.close()
        print("    OK - Connected to PostgreSQL successfully!")
        print("    OK - Database 'energy_optimizer' exists!")
    else:
        print("    SKIP - DATABASE_URL not found in .env")
except psycopg2.OperationalError as e:
    err = str(e).strip()
    print(f"    ERROR: {err}")
    print("\n    HOW TO FIX:")
    if "Connection refused" in err or "could not connect" in err:
        print("    1. PostgreSQL service is NOT running")
        print("    2. Open Windows: Start menu → search 'Services'")
        print("    3. Find 'postgresql-x64-15' → Right-click → Start")
        print("    OR open pgAdmin and it will start automatically")
    elif "password" in err.lower():
        print("    1. Wrong password in DATABASE_URL")
        print("    2. Check .env: the password Hari@123 must be Hari%40123 in the URL")
    elif "database" in err.lower() and "does not exist" in err.lower():
        print("    1. Database not created yet")
        print("    2. Open pgAdmin → right-click Databases → Create → energy_optimizer")
        print("    OR run: psql -U postgres -c \"CREATE DATABASE energy_optimizer;\"")
except Exception as e:
    print(f"    ERROR: {e}")

# Summary
print("\n" + "=" * 55)
if missing:
    print("  ACTION NEEDED: Install missing packages above")
elif "env_vars" in dir() and env_vars:
    print("  If PostgreSQL shows OK above → You are ready!")
    print("  Run: uvicorn app.main:app --reload --port 8000")
print("=" * 55 + "\n")
