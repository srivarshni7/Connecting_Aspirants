@echo off
cd /d "%~dp0backend"
echo Starting Connecting Aspirants Backend...
echo.
echo Make sure to copy .env.example to .env and configure it first.
echo.
call venv\Scripts\activate.bat
set FLASK_APP=run.py
set FLASK_ENV=development
flask run --port=5000
pause
