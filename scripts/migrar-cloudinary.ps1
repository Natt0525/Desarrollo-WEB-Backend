[CmdletBinding()]
param(
    [string]$Servidor,
    [int]$Puerto = 4000,
    [string]$Usuario,
    [string]$BaseDatos = 'bdtecnico4',
    [string]$Certificado = "$env:USERPROFILE\Downloads\isrgrootx1.pem"
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($Servidor)) {
    $Servidor = (Read-Host 'Servidor de TiDB').Trim()
}
if ([string]::IsNullOrWhiteSpace($Usuario)) {
    $Usuario = (Read-Host 'Usuario de TiDB').Trim()
}
if ([string]::IsNullOrWhiteSpace($Servidor) -or [string]::IsNullOrWhiteSpace($Usuario)) {
    throw 'El servidor y el usuario de TiDB son obligatorios.'
}

$raizProyecto = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $raizProyecto 'backend'
$migrador = Join-Path $backend 'dist\scripts\migrar-cloudinary.js'

if (-not (Test-Path -LiteralPath $Certificado -PathType Leaf)) {
    throw "No se encontro el certificado TLS: $Certificado"
}
if (-not (Test-Path -LiteralPath $migrador -PathType Leaf)) {
    throw "No se encontro el migrador compilado: $migrador"
}

$cloudName = (Read-Host 'Cloud name de Cloudinary').Trim()
$apiKey = (Read-Host 'API Key de Cloudinary').Trim()
$apiSecretSeguro = Read-Host 'API Secret de Cloudinary (no se mostrara)' -AsSecureString
$tidbPasswordSeguro = Read-Host 'Contrasena de TiDB (no se mostrara)' -AsSecureString
$punteroCloudinary = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($apiSecretSeguro)
$punteroTidb = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($tidbPasswordSeguro)

try {
    $env:CLOUDINARY_CLOUD_NAME = $cloudName
    $env:CLOUDINARY_API_KEY = $apiKey
    $env:CLOUDINARY_API_SECRET = ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($punteroCloudinary)).Trim()
    $env:TIDB_HOST = $Servidor
    $env:TIDB_PORT = [string]$Puerto
    $env:TIDB_USER = $Usuario
    $env:TIDB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($punteroTidb)
    $env:TIDB_CA_PATH = $Certificado
    $env:DB_DATABASE = $BaseDatos

    Push-Location $backend
    try {
        & node $migrador
        if ($LASTEXITCODE -ne 0) {
            throw "El migrador termino con el codigo $LASTEXITCODE."
        }
    }
    finally {
        Pop-Location
    }
}
finally {
    'CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET','TIDB_HOST','TIDB_PORT','TIDB_USER','TIDB_PASSWORD','TIDB_CA_PATH','DB_DATABASE' |
        ForEach-Object { Remove-Item "Env:$_" -ErrorAction SilentlyContinue }
    if ($punteroCloudinary -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($punteroCloudinary) }
    if ($punteroTidb -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($punteroTidb) }
}
