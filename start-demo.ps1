param(
    [switch]$ResetDb
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$ApiDir = Join-Path $RepoRoot "apps\api"
$WebDir = Join-Path $RepoRoot "apps\web"
$DbFile = Join-Path $ApiDir "demo.db"
$VenvPython = Join-Path $ApiDir ".venv\Scripts\python.exe"
$VenvUvicorn = Join-Path $ApiDir ".venv\Scripts\uvicorn.exe"

Write-Host "=== Hype2Hand Personal — Local Full-Stack Demo Launcher ===" -ForegroundColor Cyan

# 1. Ensure Python virtual environment exists
if (-not (Test-Path $VenvPython)) {
    Write-Host "[1/4] Creating Python .venv and installing dependencies..." -ForegroundColor Yellow
    Push-Location $ApiDir
    python -m venv .venv
    & (Join-Path $ApiDir ".venv\Scripts\pip.exe") install -r requirements-dev.txt -q
    Pop-Location
}

# 2. Seed SQLite demo database (idempotent)
$DbUrl = "sqlite+pysqlite:///$($DbFile -replace '\\','/')"
if ($ResetDb -and (Test-Path $DbFile)) {
    Remove-Item $DbFile -Force
}
if (-not (Test-Path $DbFile)) {
    Write-Host "[2/4] Seeding local SQLite database (200+ items, 5 Blindboxes, 5 Auction Rooms, 3 Staff accounts)..." -ForegroundColor Yellow
    Push-Location $ApiDir
    $env:DATABASE_URL = $DbUrl
    & $VenvPython -c "
import app.db.models
from app.db.base import Base
from app.db.session import get_engine
from scripts.seed_demo import main as seed_main
engine = get_engine()
Base.metadata.create_all(engine)
seed_main()
"
    Pop-Location
} else {
    Write-Host "[2/4] Using existing local demo database: $DbFile (pass -ResetDb to re-seed)" -ForegroundColor Green
}

# 3. Ensure web node_modules installed
if (-not (Test-Path (Join-Path $WebDir "node_modules"))) {
    Write-Host "[3/4] Installing Frontend dependencies..." -ForegroundColor Yellow
    Push-Location $WebDir
    npm install
    Pop-Location
}

# 4. Launch Backend (8000) & Frontend (3000) in dedicated PowerShell windows
Write-Host "[4/4] Starting Backend (http://127.0.0.1:8000) and Frontend (http://localhost:3000)..." -ForegroundColor Green

$apiCmd = "Set-Location '$ApiDir'; `$env:DATABASE_URL='$DbUrl'; `$env:AUCTION_SCHEDULER_ENABLED='true'; `$env:CORS_ORIGINS='http://localhost:3000,http://127.0.0.1:3000'; & '$VenvUvicorn' app.main:app --host 127.0.0.1 --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $apiCmd

Start-Sleep -Seconds 2

$webCmd = "Set-Location '$WebDir'; `$env:API_PROXY_TARGET='http://127.0.0.1:8000'; npm run dev -- --hostname 127.0.0.1 --port 3000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $webCmd

Write-Host ""
Write-Host "Web App : http://localhost:3000" -ForegroundColor Cyan
Write-Host "API Docs: http://127.0.0.1:8000/docs" -ForegroundColor Cyan
Write-Host "Demo Accounts:" -ForegroundColor Gray
Write-Host "  ADMIN        : admin@hype2hand.test / Admin@12345" -ForegroundColor Gray
Write-Host "  SHOP_OPERATOR: operator@hype2hand.test / Operator@12345" -ForegroundColor Gray
Write-Host "  MODERATOR    : moderator@hype2hand.test / Moderator@12345" -ForegroundColor Gray
