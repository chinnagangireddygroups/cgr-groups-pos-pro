param(
  [string]$Message = "Sync CGR Groups POS Pro build and code to GitHub"
)

$ErrorActionPreference = "Stop"
$projectDir = "D:\CGR-Groups-POS-Pro"
Set-Location $projectDir

npm run build
if (Test-Path "docs") {
  Remove-Item "docs" -Recurse -Force
}
Copy-Item -Path "dist" -Destination "docs" -Recurse -Force

git add .
$status = git status --porcelain
if ($status) {
  git commit -m $Message
} else {
  Write-Host "No local changes to commit."
}
git push -u origin main