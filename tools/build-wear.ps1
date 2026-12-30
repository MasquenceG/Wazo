<#
.SYNOPSIS
    Construit les accessoires portes (art/acc/wear.lua) : assets/wear/wear.png + wear.json.

.DESCRIPTION
    A relancer des que art/acc/wear.lua OU art/bird/bird.lua change : les
    accessoires sont dessines sur les poses exactes de l'oiseau, frame par frame.
    Les planches de revue vont dans art/preview/wear_1.png a wear_4.png.

.PARAMETER Preview
    Ecrit aussi les planches de revue.

.PARAMETER Frames
    Frames montrees sur les planches (numeros a partir de 1, separes par des virgules).

    NB : fichier en ASCII (PowerShell 5.1 lit les .ps1 sans BOM en ANSI).
#>
param([switch]$Preview, [string]$Frames = '')

$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$ase = 'C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1'
$tmp = Join-Path $root 'art\build\wear'
New-Item -ItemType Directory -Force $tmp, (Join-Path $root 'assets\wear'), (Join-Path $root 'art\preview') | Out-Null
Get-ChildItem $tmp -File | Remove-Item -Force

$opts = @("bird=$root\art\bird\bird.lua", "birdpng=$root\assets\sprites\bird.png")
if ($Preview) { $opts += 'preview=1' }
if ($Frames) { $opts += "frames=$Frames" }
& $ase lua "$root\art\acc\wear.lua" --out $tmp @opts

if (-not (Test-Path "$tmp\wear.png") -or -not (Test-Path "$tmp\wear.json")) { Write-Error 'wear : construction en echec'; exit 1 }
Copy-Item "$tmp\wear.png", "$tmp\wear.json" (Join-Path $root 'assets\wear') -Force
if ($Preview) { Copy-Item "$tmp\wear_*.png" (Join-Path $root 'art\preview') -Force }
Write-Host 'wear : assets/wear/ a jour'
