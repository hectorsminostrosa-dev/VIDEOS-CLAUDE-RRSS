# Guarda el proyecto en GitHub: copia las skills y la memoria de Claude a _entorno\,
# registra los cambios y los sube.
#
# Uso:  powershell -ExecutionPolicy Bypass -File _entorno\guardar.ps1 "mensaje opcional"

param([string]$Mensaje = "")

$ErrorActionPreference = "Stop"
$env:Path = "D:\herramientas\git\cmd;" + $env:Path
$Proyecto = Split-Path -Parent $PSScriptRoot
Set-Location $Proyecto

# Primero trae lo nuevo de GitHub (por ejemplo, cambios hechos desde otra sesión), sin mezclar a la fuerza
& git pull --ff-only -q
if ($LASTEXITCODE -ne 0) { throw "No se pudo traer lo nuevo de GitHub: revisa los cambios antes de guardar" }

# Skills que no se respaldan aunque estén en este PC (2026-11-25: 3dviz-pro-max, autor no identificado y sin uso)
$SkillsFuera = @("3dviz-pro-max")

# Skills y memoria de este PC -> _entorno\
$skills = "$env:USERPROFILE\.claude\skills"
$clave = ($Proyecto -replace '[^A-Za-z0-9]', '-')
$mem = "$env:USERPROFILE\.claude\projects\$clave\memory"
if (Test-Path $skills) {
    & robocopy $skills "$Proyecto\_entorno\skills" /MIR /XD $SkillsFuera /NFL /NDL /NJH /NJS /NP | Out-Null
    foreach ($s in $SkillsFuera) { if (Test-Path "$Proyecto\_entorno\skills\$s") { Remove-Item -Recurse -Force "$Proyecto\_entorno\skills\$s" } }
    foreach ($s in $SkillsFuera) { if (Test-Path "$skills\$s") { Write-Host "Aviso: la skill $s sigue en este PC ($skills\$s). Bórrala si no la usas." -ForegroundColor Yellow } }
}
if (Test-Path $mem) {
    & robocopy $mem "$Proyecto\_entorno\memoria" /MIR /NFL /NDL /NJH /NJS /NP | Out-Null
}

# Firma de los registros (la configuración local no viaja con el repositorio)
if (-not (& git config user.email)) {
    & git config user.name "Videos RRSS"
    & git config user.email "videos-rrss@users.noreply.github.com"
}

& git add -A
& git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host "No hay cambios que guardar."; exit 0 }
if (-not $Mensaje) { $Mensaje = "Guardado " + (Get-Date -Format "yyyy-MM-dd HH:mm") }
& git commit -q -m $Mensaje
& git push
if ($LASTEXITCODE -ne 0) { throw "No se pudo subir a GitHub" }
Write-Host "Guardado y subido a GitHub." -ForegroundColor Green
