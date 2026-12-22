# AGRISENSE — Pan-India Multilingual Crop Intelligence

A clean, zero-paid-API hackathon web app that blends free historical agricultural datasets, lightweight Random Forest ML models, live Open-Meteo weather, pan-India language auto-detection, browser voice readout, and a scroll-driven 3D farm plot storytelling experience.

## Quick Start

### 1. Start the Backend (FastAPI)
```powershell
python -m uvicorn backend.main:app --reload --port 8000
```
API docs: `http://127.0.0.1:8000/docs`

### 2. Start the Frontend (React + Vite + Tailwind + Three.js)
```powershell
npm run dev --prefix frontend
```
App URL: `http://localhost:5173`

### 3. Swap in Real Kaggle CSV Datasets Anytime
Place the real datasets into `data/`:
- `data/Crop_recommendation.csv` (`N,P,K,temperature,humidity,ph,rainfall,label`)
- `data/crop_yield.csv` (`Crop,Crop_Year,Season,State,Area,Production,Annual_Rainfall,Fertilizer,Pesticide,Yield`)

Then retrain:
```powershell
python backend/ml/train.py
```

### 4. One-Click Startup (Windows PowerShell)
Run `.\start_agrisense.ps1` (or `.\start_algosense.ps1`) to launch both servers in separate terminals.
