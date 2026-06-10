# Task 2: Fix Prisma/SQLAlchemy Timestamp Type Mismatch

## Problem
Prisma stores dates as integer timestamps (milliseconds) in SQLite, but SQLAlchemy models used `DateTime` columns. When SQLAlchemy reads these integer values, it gets ints instead of datetime objects, causing crashes.

## Files Modified
1. `/home/z/my-project/mini-services/api-service/database.py` - All DateTime → Integer
2. `/home/z/my-project/mini-services/api-service/main.py` - model_to_dict + all datetime assignments
3. `/home/z/my-project/mini-services/api-service/auth_utils.py` - session expiry comparison
4. `/home/z/my-project/mini-services/api-service/seed.py` - seed data timestamp values

## Key Changes
- All `Column(DateTime, ...)` → `Column(Integer, nullable=True)` 
- All `datetime.utcnow()` → `int(time.time() * 1000)` (ms timestamps)
- model_to_dict converts integer timestamps to ISO format strings for API responses
- Auth comparison: `session.expires > int(time.time() * 1000)`

## Status: COMPLETED
All imports verified working. Test: `from database import *; from auth_utils import *; import main; print('OK')` → OK
