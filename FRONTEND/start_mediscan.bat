@echo off
echo =========================================
echo       Starting MediScan AI System
echo =========================================

:: Start the Python FastAPI Backend in a new terminal window
echo Starting Backend (FastAPI)...
start "MediScan Backend" cmd /k "cd /d "d:\medi backend (2)\medi backend" && title MediScan Backend && uvicorn app.main:app --reload"

:: Start the React Frontend in a new terminal window
echo Starting Frontend (React/Vite)...
start "MediScan Frontend" cmd /k "cd /d "d:\FRONTEND" && title MediScan Frontend && npm run dev"

echo.
echo Both servers are starting up!
echo - The backend will run on http://localhost:8000
echo - The frontend will run on http://localhost:5173
echo.
echo You can close this window now. The servers will keep running in their new windows.
pause
