# AM FORD PROJECT INTEGRITY CHECKER (Fixed)
# -----------------------------------------

Write-Host "`n--- [1/3] RUNNING LINT CHECK (ANY TYPES) ---" -ForegroundColor Cyan
npm run lint

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n[!] Linting failed. Please fix any 'any' types or syntax errors." -ForegroundColor Red
} else {
    Write-Host "`n[✓] Linting passed!" -ForegroundColor Green
}

Write-Host "`n--- [2/3] RUNNING TYPE CHECK (TSC) ---" -ForegroundColor Cyan
npx tsc --noEmit

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n[!] Type checking failed. Please check your component props." -ForegroundColor Red
} else {
    Write-Host "`n[✓] Type checking passed!" -ForegroundColor Green
}

Write-Host "`n--- [3/3] RUNNING PRODUCTION BUILD (CSS/TAILWIND) ---" -ForegroundColor Cyan
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n[!] Build failed. Check globals.css for Tailwind v4 errors." -ForegroundColor Red
} else {
    Write-Host "`n[✓] Build successful! Project is healthy." -ForegroundColor Green
    Write-Host "`nALL SYSTEMS GO. READY FOR DEPLOYMENT." -ForegroundColor Cyan -BackgroundColor DarkBlue
}
