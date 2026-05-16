# AM Ford Workshop Pre-Deployment Audit Script
Clear-Host
Write-Host "--- AM Ford Pre-Deployment Shield ---" -ForegroundColor Cyan
Write-Host "Starting comprehensive system audit..." -ForegroundColor Gray
Write-Host ""

$ErrorLog = "deploy-audit.log"
if (Test-Path $ErrorLog) { Remove-Item $ErrorLog }

# 1. Environment Check
Write-Host "[1/3] Checking Environment..." -ForegroundColor Yellow
if (-not (Test-Path ".env.local") -and -not (Test-Path ".env")) {
    Write-Host "(!) Warning: No .env files detected. Ensure environment variables are set on Vercel." -ForegroundColor Gray
} else {
    Write-Host "(v) Environment files detected." -ForegroundColor Green
}

# 2. Production Build Audit
Write-Host "[2/3] Running Production Build Audit (TS and CSS)..." -ForegroundColor Yellow
Write-Host "This may take 30-60 seconds. Please wait..." -ForegroundColor Gray

# Run build and capture everything
npx next build > $ErrorLog 2>&1

$BuildSuccess = $LASTEXITCODE -eq 0

# 3. Analyze Results
Write-Host "[3/3] Analyzing Audit Logs..." -ForegroundColor Yellow

if ($BuildSuccess) {
    Write-Host ""
    Write-Host "PASS: System is ready for Vercel deployment!" -ForegroundColor Green -BackgroundColor Black
    Write-Host "All routes pre-rendered successfully." -ForegroundColor Gray
    Remove-Item $ErrorLog
} else {
    Write-Host ""
    Write-Host "FAIL: Build errors detected." -ForegroundColor Red -BackgroundColor Black
    Write-Host "-------------------------------------------" -ForegroundColor Red
    
    # Extract the most relevant error lines for quick viewing
    $Errors = Get-Content $ErrorLog | Select-String -Pattern "Error:", "Type error:", "⨯", "Failed to type check" -Context 0,2
    if ($Errors) {
        Write-Host "Primary issues identified:" -ForegroundColor Yellow
        $Errors | ForEach-Object { Write-Host $_.ToString() -ForegroundColor White }
    } else {
        Write-Host "Check 'deploy-audit.log' for the full technical breakdown." -ForegroundColor Gray
    }
    Write-Host "-------------------------------------------" -ForegroundColor Red
}

Write-Host ""
Write-Host "Audit concluded at: $(Get-Date)" -ForegroundColor Gray
