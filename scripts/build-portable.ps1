# MiraNovel Portable Build Script
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "1. Checking frontend assets..." -ForegroundColor Cyan

# Versuche npm im PATH oder in bekannten Standardverzeichnissen zu finden
$npmCmd = Get-Command "npm" -ErrorAction SilentlyContinue
if (-not $npmCmd) {
    $commonNodePaths = @(
        "$env:ProgramFiles\nodejs",
        "${env:ProgramFiles(x86)}\nodejs",
        "$env:APPDATA\npm",
        "$env:LOCALAPPDATA\Programs\node",
        "$env:LOCALAPPDATA\Programs\nodejs",
        "C:\Program Files\nodejs",
        "C:\Program Files (x86)\nodejs",
        "D:\Programs\nodejs",
        "D:\Dev\nodejs"
    )
    foreach ($p in $commonNodePaths) {
        if (Test-Path "$p\npm.cmd") {
            $env:Path = "$p;$env:Path"
            $npmCmd = Get-Command "npm" -ErrorAction SilentlyContinue
            break
        }
    }
}

if ($npmCmd) {
    Write-Host "  -> npm gefunden ($($npmCmd.Source)). Baue Frontend neu..." -ForegroundColor Cyan
    & npm run build
} else {
    if (Test-Path "$root\dist\index.html") {
        Write-Host "  -> Hinweis: 'npm' nicht im System-Pfad gefunden. Verwende bestehende Dateien aus dist/..." -ForegroundColor Yellow
    } else {
        throw "'npm' wurde nicht gefunden und kein bestehender dist/-Ordner ist vorhanden. Bitte installieren Sie Node.js (https://nodejs.org)."
    }
}

Write-Host "2. Packaging dist/ to dist.zip..." -ForegroundColor Cyan
if (Test-Path "$root\dist.zip") {
    Remove-Item "$root\dist.zip" -Force
}
Compress-Archive -Path "$root\dist\*" -DestinationPath "$root\dist.zip" -Force

Write-Host "3. Building standalone Tauri 2 release binary..." -ForegroundColor Cyan
& npx @tauri-apps/cli build --no-bundle
if ($LASTEXITCODE -ne 0) {
    throw "Tauri build fehlgeschlagen."
}

# 4. Erstelle saubere Portable-Ordnerstruktur (MiraNovel/ + Dict/)
Write-Host "4. Packaging portable directory structure..." -ForegroundColor Cyan
$portableDir = "$root\dist-portable\MiraNovel"
if (Test-Path "$root\dist-portable") {
    Remove-Item "$root\dist-portable" -Recurse -Force
}
New-Item -ItemType Directory -Path "$portableDir\Dict" -Force | Out-Null

Copy-Item "$root\src-tauri\target\release\miranovel-app.exe" "$portableDir\MiraNovel.exe" -Force
Copy-Item "$root\src-tauri\resources\dict\*" "$portableDir\Dict\" -Recurse -Force

# ZIP der gesamten portablen Distribution
if (Test-Path "$root\MiraNovel-Portable.zip") {
    Remove-Item "$root\MiraNovel-Portable.zip" -Force
}
Compress-Archive -Path "$portableDir" -DestinationPath "$root\MiraNovel-Portable.zip" -Force

$size = (Get-Item "$portableDir\MiraNovel.exe").Length / 1MB
Write-Host "MiraNovel Native Portable successfully packaged in: $portableDir" -ForegroundColor Green
Write-Host "  -> MiraNovel.exe: $([math]::Round($size, 2)) MB (Eingebettetes Frontend, 100% autark)" -ForegroundColor Green
Write-Host "  -> Dict/ Ordner mit dilek_*.db und languages.json enthalten." -ForegroundColor Green
Write-Host "  -> Zip-Archiv: $root\MiraNovel-Portable.zip" -ForegroundColor Green
