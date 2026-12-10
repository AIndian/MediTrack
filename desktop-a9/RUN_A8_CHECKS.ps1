# MediTrack Desktop - Assignment 8 verification (Windows PowerShell)
# Usage: powershell -ExecutionPolicy Bypass -File .\RUN_A8_CHECKS.ps1
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
function Step($name, $cmd) { Write-Host "`n=== $name ===" -ForegroundColor Cyan; cmd /c "$cmd 2>&1"; if ($LASTEXITCODE -eq 0) { Write-Host "PASS: $name" -ForegroundColor Green } else { Write-Host "FAIL: $name" -ForegroundColor Red } }
Step 'Install dependencies (adds electron-updater)' 'npm install'
Step 'ESLint' 'npm run lint'
Step 'Jest + coverage (main, preload, IPC, renderer, updater)' 'npm test'
Step 'Windows installer' 'npm run dist:win'
if (Test-Path coverage\lcov-report\index.html) { Start-Process coverage\lcov-report\index.html }
Write-Host "`nScreenshot the coverage page. Installer: release\MediTrack Desktop Setup 1.0.0.exe"
