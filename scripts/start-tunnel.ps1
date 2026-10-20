# scripts/start-tunnel.ps1 - Automatic Cloudflare Tunnel Runner for SR Finance
$ErrorActionPreference = "Stop"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "       SR FINANCE - LIVE BACKEND TUNNEL           " -ForegroundColor Yellow
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Check if XAMPP Apache is running
Write-Host "`n[1/3] Checking Local XAMPP Apache..." -ForegroundColor Cyan
try {
    $res = Invoke-RestMethod -Uri "http://127.0.0.1/SR_FINANCE_WEB_BE/api/v1/" -TimeoutSec 3 -ErrorAction Stop
    if ($res.status -eq "online") {
        Write-Host "      [OK] XAMPP Apache is running and SR_FINANCE_WEB_BE is online!" -ForegroundColor Green
    }
} catch {
    Write-Host "      [WARNING] Could not reach http://localhost/SR_FINANCE_WEB_BE/api/v1/" -ForegroundColor Yellow
    Write-Host "      Please make sure Apache and MySQL are started in XAMPP Control Panel!" -ForegroundColor Yellow
}

# 2. Check cloudflared.exe
$cloudflaredPath = "C:\Users\ADMIN\cloudflared.exe"
if (-not (Test-Path $cloudflaredPath)) {
    $found = Get-Command cloudflared -ErrorAction SilentlyContinue
    if ($found) {
        $cloudflaredPath = $found.Source
    } else {
        Write-Host "`n[ERROR] cloudflared.exe not found at $cloudflaredPath!" -ForegroundColor Red
        Exit 1
    }
}

Write-Host "`n[2/3] Starting Cloudflare Tunnel..." -ForegroundColor Cyan
Write-Host "      Connecting local XAMPP (Port 80) to Cloudflare..." -ForegroundColor Gray

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $cloudflaredPath
$psi.Arguments = "tunnel --url http://localhost:80"
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.UseShellExecute = $false
$psi.CreateNoWindow = $true

$process = [System.Diagnostics.Process]::Start($psi)

$appDir = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $appDir ".env"
$easFile = Join-Path $appDir "eas.json"

$tunnelUrl = $null
$foundUrl = $false

# Read stderr/stdout where cloudflared outputs quick tunnel URL
while (-not $process.HasExited -and -not $foundUrl) {
    $line = $process.StandardError.ReadLine()
    if ($line) {
        if ($line -match "(https://[a-zA-Z0-9-]+\.trycloudflare\.com)") {
            $tunnelUrl = $matches[1]
            $foundUrl = $true
            break
        }
    }
}

if ($tunnelUrl) {
    $apiUrl = "$tunnelUrl/SR_FINANCE_WEB_BE/api/v1"
    Write-Host "`n[3/3] Tunnel Created Successfully!" -ForegroundColor Green
    Write-Host "==================================================" -ForegroundColor Green
    Write-Host " LIVE API URL: $apiUrl" -ForegroundColor Yellow
    Write-Host "==================================================" -ForegroundColor Green

    # Update .env
    if (Test-Path $envFile) {
        $envContent = Get-Content $envFile -Raw
        $newEnv = $envContent -replace 'EXPO_PUBLIC_API_URL=.*', "EXPO_PUBLIC_API_URL=$apiUrl"
        Set-Content -Path $envFile -Value $newEnv -NoNewline
        Write-Host "[OK] Updated: .env" -ForegroundColor Green
    }

    # Update eas.json
    if (Test-Path $easFile) {
        $easContent = Get-Content $easFile -Raw
        $newEas = $easContent -replace '("EXPO_PUBLIC_API_URL":\s*")[^"]*(")', "`${1}$apiUrl`${2}"
        Set-Content -Path $easFile -Value $newEas -NoNewline
        Write-Host "[OK] Updated: eas.json" -ForegroundColor Green
    }

    Write-Host "`nYour Mobile App can now connect from anywhere via 4G/5G/Wi-Fi!" -ForegroundColor Cyan
    Write-Host "Press Ctrl + C in this window to stop the tunnel.`n" -ForegroundColor Gray

    # Forward remaining output
    while (-not $process.HasExited) {
        $errLine = $process.StandardError.ReadLine()
        if ($errLine -and -not ($errLine -match "metrics|precheck")) {
            # silently keep running
        }
        Start-Sleep -Milliseconds 200
    }
} else {
    Write-Host "`n[ERROR] Failed to obtain tunnel URL from cloudflared." -ForegroundColor Red
}
