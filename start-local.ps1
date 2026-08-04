# PowerShell script to start both API backend and React frontend locally

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   Starting AI Fraud Detection System (Local API)  " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# Start Python FastAPI backend in background job
Write-Host "`n[1/2] Starting Python FastAPI Backend on http://localhost:8000..." -ForegroundColor Yellow
$backendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; python -m uvicorn app.main:app --port 8000 --reload" -PassThru

# Start Vite React frontend
Write-Host "[2/2] Starting React Frontend on http://localhost:5173..." -ForegroundColor Green
cd "$PSScriptRoot\fraudintel-frontend"
npm run dev
