# Generates a root .env with strong random secrets.  Run from the EventHub folder:
#   .\scripts\setup-env.ps1          (add -Force to overwrite an existing .env)
param([switch]$Force)
$ErrorActionPreference = 'Stop'
if ((Test-Path .env) -and -not $Force) { Write-Host ".env already exists. Use -Force to overwrite."; exit 1 }

function New-Secret([int]$Length) {
  $bytes = New-Object byte[] ($Length * 3)
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $s = ([Convert]::ToBase64String($bytes) -replace '[^a-zA-Z0-9]', '')
  return $s.Substring(0, $Length)
}
$mongo = New-Secret 24
$jwt   = New-Secret 48
$admin = (New-Secret 14) + "a1"
$org   = (New-Secret 12) + "a1"

@"
MONGO_INITDB_ROOT_USERNAME=eventhub
MONGO_INITDB_ROOT_PASSWORD=$mongo
JWT_SECRET=$jwt
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=admin@eventhub.com
ADMIN_PASSWORD=$admin
SEED_EVENTS=true
SEED_ORGANIZER_PASSWORD=$org
"@ | Set-Content -Encoding ascii .env

Write-Host "Created .env (never commit or share it)."
Write-Host "Admin login:     admin@eventhub.com / $admin"
Write-Host "Demo organizer:  organizer@eventhub.tn / $org"
