param(
  [string]$Message = "Update CGR Groups POS build and editable data.json"
)
$ErrorActionPreference = "Stop"
Set-Location "D:\CGR-Groups-POS-Pro"
npm run build
if (Test-Path "docs") { Remove-Item "docs" -Recurse -Force }
Copy-Item -Path "dist" -Destination "docs" -Recurse -Force
if (-not (Test-Path "docs\data.json")) {
  "{}" | Out-File -FilePath "docs\data.json" -Encoding utf8
}
git add .
if (git status --porcelain) {
  git commit -m $Message
}
git push -u origin main