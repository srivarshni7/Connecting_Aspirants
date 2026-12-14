@echo off
echo ============================================
echo  Connecting Aspirants 2.0 — First-Time Setup
echo ============================================
echo.

echo [1/4] Installing frontend dependencies...
cd /d "%~dp0frontend"
call npm install
if %errorlevel% neq 0 (echo ERROR: npm install failed & pause & exit /b 1)

echo [2/4] Activating backend venv...
cd /d "%~dp0backend"
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate.bat

echo [3/4] Installing backend dependencies...
pip install -r requirements.txt
if %errorlevel% neq 0 (echo ERROR: pip install failed & pause & exit /b 1)

echo [4/4] Running database migrations and seed...
set FLASK_APP=run.py
set FLASK_ENV=development
set DATABASE_URL=sqlite:///app.db
set SECRET_KEY=change-this-secret
set JWT_SECRET_KEY=change-this-jwt-secret
set DEV_EMAIL_MODE=true
flask db init 2>nul
flask db migrate -m "initial migration"
flask db upgrade
flask seed

echo.
echo ============================================
echo  Setup complete!
echo  
echo  Admin login:
echo    Email:    admin@connectingaspirants.com
echo    Password: changeme123
echo  
echo  IMPORTANT: Change the admin password after first login!
echo  
echo  To start:
echo    Backend:  run start-backend.bat
echo    Frontend: run start-frontend.bat
echo ============================================
pause
