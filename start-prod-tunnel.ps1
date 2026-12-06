param(
    [switch]$SkipBuild,
    [int]$WebPort = 3000,
    [int]$ApiPort = 8000
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$ApiDir = Join-Path $RepoRoot "apps\api"
$WebDir = Join-Path $RepoRoot "apps\web"
$DbFile = Join-Path $ApiDir "demo.db"
$VenvUvicorn = Join-Path $ApiDir ".venv\Scripts\uvicorn.exe"

$CloudflaredCmd = Get-Command cloudflared -ErrorAction SilentlyContinue
if ($CloudflaredCmd) {
    $CloudflaredExe = $CloudflaredCmd.Source
} else {
    $LocalCloudflared = Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe"
    if (-not (Test-Path $LocalCloudflared)) {
        New-Item -ItemType Directory -Force -Path (Split-Path $LocalCloudflared) | Out-Null
        Write-Host "[1/4] Downloading official Cloudflare cloudflared binary..." -ForegroundColor Yellow
        curl.exe -fSL -o $LocalCloudflared "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
    }
    $CloudflaredExe = $LocalCloudflared
}

if (-not $SkipBuild) {
    Write-Host "[2/4] Building Next.js 16 production bundle..." -ForegroundColor Yellow
    Push-Location $WebDir
    $env:API_PROXY_TARGET = "http://127.0.0.1:$ApiPort"
    $env:NEXT_TELEMETRY_DISABLED = "1"
    npm run build
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Next.js production build failed." }
    Pop-Location
}

$DbUrl = "sqlite+pysqlite:///$($DbFile -replace '\\','/')"
Write-Host "[3/4] Starting FastAPI (127.0.0.1:$ApiPort) and Next.js production (127.0.0.1:$WebPort)..." -ForegroundColor Green

$apiCmd = "Set-Location '$ApiDir'; `$env:DATABASE_URL='$DbUrl'; `$env:AUTO_BOOTSTRAP_DEMO_DB='true'; `$env:AUCTION_SCHEDULER_ENABLED='true'; & '$VenvUvicorn' app.main:app --host 127.0.0.1 --port $ApiPort --proxy-headers --forwarded-allow-ips='*'"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $apiCmd

Start-Sleep -Seconds 3

$webCmd = "Set-Location '$WebDir'; `$env:API_PROXY_TARGET='http://127.0.0.1:$ApiPort'; `$env:NEXT_TELEMETRY_DISABLED='1'; npm run start -- --hostname 127.0.0.1 --port $WebPort"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $webCmd

Start-Sleep -Seconds 3

Write-Host "[4/4] Opening Cloudflare Quick Tunnel -> http://127.0.0.1:$WebPort ..." -ForegroundColor Cyan
& $CloudflaredExe tunnel --url "http://127.0.0.1:$WebPort"
