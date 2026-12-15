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
$cliente = 'C:\xampp\mysql\bin\mysql.exe'
$respaldo = Join-Path $raizProyecto 'respaldos\bdtecnico4-completo-20261214.sql'
$respaldoTemporal = Join-Path ([System.IO.Path]::GetTempPath()) 'zion-tech-tidb-import.sql'

function Confirmar-Archivo {
    param(
        [string]$Ruta,
        [string]$Descripcion
    )

    if (-not (Test-Path -LiteralPath $Ruta -PathType Leaf)) {
        throw "No se encontro ${Descripcion}: $Ruta"
    }
}

function Invocar-MySql {
    param(
        [string]$Consulta,
        [string]$Base = 'sys'
    )

    $argumentos = @(
        "--host=$Servidor"
        "--port=$Puerto"
        "--user=$Usuario"
        '--protocol=TCP'
        "--ssl-ca=$Certificado"
        '--ssl-verify-server-cert'
        '--connect-timeout=20'
        '--default-character-set=utf8mb4'
        '--batch'
        '--skip-column-names'
        "--database=$Base"
        "--execute=$Consulta"
    )

    $salida = & $cliente @argumentos 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "TiDB rechazo la operacion:`n$($salida -join [Environment]::NewLine)"
    }

    return $salida
}

Confirmar-Archivo -Ruta $cliente -Descripcion 'el cliente MySQL de XAMPP'
Confirmar-Archivo -Ruta $respaldo -Descripcion 'el respaldo de bdtecnico4'
Confirmar-Archivo -Ruta $Certificado -Descripcion 'el certificado TLS de TiDB'

Write-Host 'Importacion segura de bdtecnico4 a TiDB Cloud'
Write-Host 'La contrasena no se mostrara ni se guardara en archivos.'
$contrasenaSegura = Read-Host 'Pega la contrasena nueva de TiDB y presiona Enter' -AsSecureString
$puntero = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($contrasenaSegura)

try {
    $env:MYSQL_PWD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($puntero)

    Write-Host 'Comprobando la conexion cifrada...'
    [void](Invocar-MySql -Consulta 'SELECT VERSION();')

    $nombreBase = $BaseDatos.Replace('`', '``')
    [void](Invocar-MySql -Consulta "CREATE DATABASE IF NOT EXISTS ``$nombreBase`` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;")

    $tablasActuales = @(Invocar-MySql -Base $BaseDatos -Consulta 'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE();')[-1].ToString().Trim()
    if ([int]$tablasActuales -ne 0) {
        throw "La base $BaseDatos ya contiene $tablasActuales tabla(s). Se cancelo la importacion para no sobrescribir datos."
    }

    Write-Host 'Preparando una copia compatible con TiDB...'
    $contenido = [System.IO.File]::ReadAllText($respaldo, [System.Text.Encoding]::UTF8)
    $contenido = [regex]::Replace($contenido, '(?m)^(?:LOCK TABLES .+|UNLOCK TABLES;)\r?\n', '')
    [System.IO.File]::WriteAllText(
        $respaldoTemporal,
        $contenido,
        [System.Text.UTF8Encoding]::new($false)
    )

    $rutaFuente = $respaldoTemporal.Replace('\', '/')
    Write-Host 'Importando estructura y datos...'
    [void](Invocar-MySql -Base $BaseDatos -Consulta "SOURCE $rutaFuente;")

    $tablas = @(Invocar-MySql -Base $BaseDatos -Consulta 'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE();')[-1].ToString().Trim()
    $migraciones = @(Invocar-MySql -Base $BaseDatos -Consulta 'SELECT COUNT(*) FROM migraciones_esquema;')[-1].ToString().Trim()

    if ([int]$tablas -ne 31 -or [int]$migraciones -ne 5) {
        throw "La verificacion no coincide con el respaldo: tablas=$tablas, migraciones=$migraciones."
    }

    Write-Host "Importacion completada correctamente: tablas=$tablas, migraciones=$migraciones." -ForegroundColor Green
}
finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
    if ($puntero -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($puntero)
    }
    if (Test-Path -LiteralPath $respaldoTemporal -PathType Leaf) {
        Remove-Item -LiteralPath $respaldoTemporal -Force
    }
}
