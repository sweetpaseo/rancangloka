<#
.SYNOPSIS
Secure Credential Setup for Hermes A2A (Gravy Identity) via PowerShell
File: scripts/input-a2a-token.ps1

Guarantees:
- Masked console input using Read-Host -AsSecureString
- Zero token display or echo
- Written to state/staging/secrets/hermes-a2a-gravy.secret
- Excluded from Git and Syncthing
#>

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
$SecretsDir = Join-Path $ProjectRoot "state\staging\secrets"
$SecretFile = Join-Path $SecretsDir "hermes-a2a-gravy.secret"

Write-Host "===========================================================" -ForegroundColor Cyan
Write-Host " RancangLoka & Hermes A2A - Secure Token Setup (PowerShell)" -ForegroundColor Cyan
Write-Host "===========================================================" -ForegroundColor Cyan
Write-Host "Target: state\staging\secrets\hermes-a2a-gravy.secret`n"

$SecureToken = Read-Host -Prompt "Enter Gravy Bearer Token" -AsSecureString
if (-not $SecureToken -or $SecureToken.Length -eq 0) {
    Write-Host "[ERROR] Token cannot be empty. Setup aborted." -ForegroundColor Red
    exit 1
}

$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureToken)
$PlainText = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($BSTR)

$CleanToken = $PlainText.Trim()

if (-not (Test-Path $SecretsDir)) {
    New-Item -ItemType Directory -Path $SecretsDir -Force | Out-Null
}

[System.IO.File]::WriteAllText($SecretFile, $CleanToken, [System.Text.Encoding]::UTF8)

# Calculate SHA-256 fingerprint
$SHA256 = [System.Security.Cryptography.SHA256]::Create()
$Bytes = [System.Text.Encoding]::UTF8.GetBytes($CleanToken)
$HashBytes = $SHA256.ComputeHash($Bytes)
$HashString = [System.BitConverter]::ToString($HashBytes).Replace("-", "").ToLower()

$CleanToken = $null
$PlainText = $null
$SecureToken = $null

Write-Host "`n[SUCCESS] Token securely saved." -ForegroundColor Green
Write-Host "- Length: $($Bytes.Length) characters"
Write-Host "- SHA-256 fingerprint: $($HashString.Substring(0, 12))...$($HashString.Substring($HashString.Length - 8))"
Write-Host "- File: state\staging\secrets\hermes-a2a-gravy.secret"
Write-Host "`nRun verification:" -ForegroundColor Yellow
Write-Host "  node scripts/test-hermes-a2a-client.mjs`n"
