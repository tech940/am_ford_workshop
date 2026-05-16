# Simplified Audit Script
Write-Host "🚀 Running Next.js Build Audit..."
npx next build > build-errors.log 2>&1
Write-Host "✅ Done. Read build-errors.log for results."
