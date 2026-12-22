# Launches AlgoSense FastAPI backend and React Vite frontend in separate windows
Write-Host "Starting AlgoSense Backend (port 8000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; python -m uvicorn backend.main:app --reload --port 8000"

Write-Host "Starting AlgoSense Frontend (port 5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npm run dev --prefix frontend"

Write-Host "AlgoSense ready at http://localhost:5173" -ForegroundColor Green
