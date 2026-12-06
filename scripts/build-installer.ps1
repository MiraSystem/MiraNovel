# MiraNovel Windows Installer Build Script
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " MiraNovel Windows Setup Builder        " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# 1. Sicherstellen, dass MiraNovel-Portable.exe existiert
if (-not (Test-Path "$root\MiraNovel-Portable.exe")) {
    Write-Host "[1/5] Erstelle MiraNovel Base Application..." -ForegroundColor Yellow
    & "$root\scripts\build-portable.ps1"
} else {
    Write-Host "[1/5] MiraNovel Base Application vorhanden." -ForegroundColor Green
}

# 2. Kompiliere uninstall.exe
Write-Host "[2/5] Kompiliere uninstall.exe..." -ForegroundColor Yellow
$uninstSrc = "$root\src-installer\UninstallProgram.cs"
$uninstOut = "$root\uninstall.exe"
Stop-Process -Name "uninstall" -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 200

& $csc /target:winexe /optimize+ `
    /win32icon:"$root\src-tauri\icons\icon.ico" `
    /r:System.dll /r:System.Windows.Forms.dll `
    /out:"$uninstOut" "$uninstSrc"

if (-not (Test-Path "$uninstOut")) {
    throw "Fehler beim Kompilieren von uninstall.exe"
}
Write-Host "  -> uninstall.exe erfolgreich kompiliert." -ForegroundColor Green

# 3. Payload Ordner schnüren
Write-Host "[3/5] Erstelle Installer-Payload (app.zip)..." -ForegroundColor Yellow
$payloadDir = "$root\build_payload"
if (Test-Path $payloadDir) {
    Remove-Item $payloadDir -Recurse -Force
}
New-Item -ItemType Directory -Path $payloadDir | Out-Null

Copy-Item "$root\MiraNovel-Portable.exe" "$payloadDir\MiraNovel.exe" -Force
Copy-Item "$uninstOut" "$payloadDir\uninstall.exe" -Force
Copy-Item "$root\src-tauri\icons\icon.ico" "$payloadDir\icon.ico" -Force

if (Test-Path "$root\app.zip") {
    Remove-Item "$root\app.zip" -Force
}
Compress-Archive -Path "$payloadDir\*" -DestinationPath "$root\app.zip" -Force
Remove-Item $payloadDir -Recurse -Force
Remove-Item "$uninstOut" -Force

Write-Host "  -> app.zip erfolgreich erstellt." -ForegroundColor Green

# 4. Kompiliere MiraNovel-Setup.exe
Write-Host "[4/5] Kompiliere MiraNovel-Setup.exe..." -ForegroundColor Yellow
Stop-Process -Name "MiraNovel-Setup" -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 200

$setupSrc = "$root\src-installer\SetupProgram.cs"
$setupOut = "$root\MiraNovel-Setup.exe"

& $csc /target:winexe /optimize+ `
    /win32icon:"$root\src-tauri\icons\icon.ico" `
    /resource:"$root\app.zip" `
    /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll `
    /out:"$setupOut" "$setupSrc"

# 5. Aufräumen
if (Test-Path "$root\app.zip") {
    Remove-Item "$root\app.zip" -Force
}

if (Test-Path "$setupOut") {
    $size = (Get-Item "$setupOut").Length / 1MB
    Write-Host "========================================" -ForegroundColor Green
    Write-Host " ERFOLG: MiraNovel-Setup.exe erstellt! " -ForegroundColor Green
    Write-Host " Pfad: $setupOut" -ForegroundColor Green
    Write-Host " Größe: $([math]::Round($size, 2)) MB" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
} else {
    throw "MiraNovel-Setup.exe wurde nicht erzeugt!"
}
