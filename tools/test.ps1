<#
.SYNOPSIS
    Tests unitaires de Wazo (node --test) dans Docker, image node:22-alpine.

.DESCRIPTION
    Rien a installer : le projet est monte en lecture seule dans le conteneur.
    Fichiers de test : tests/**/*.test.js (modules ES).

    NB : 'node --test tests/' ne marche pas avec Node 22 (le dossier est pris
    pour un module : "Cannot find module '/app/tests'"). On passe donc un motif
    glob, developpe par Node lui-meme (aucun shell dans le conteneur).

    NB : fichier en ASCII (PowerShell 5.1 lit les .ps1 sans BOM en ANSI).

.PARAMETER Pattern
    Fichiers ou motifs a tester, relatifs a la racine (defaut : tests/**/*.test.js).

.EXAMPLE
    .\tools\test.ps1
.EXAMPLE
    .\tools\test.ps1 tests/game/needs.test.js
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0, ValueFromRemainingArguments = $true)]
    [string[]]$Pattern = @('tests/**/*.test.js')
)

# 'Continue' : la sortie stderr de docker / node ne doit pas faire avorter
# le script en PowerShell 5.1 ; seul le code de sortie compte.
$ErrorActionPreference = 'Continue'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "[!] Commande docker introuvable : Docker Desktop est-il installe ?" -ForegroundColor Red
    exit 1
}

$root = Split-Path -Parent $PSScriptRoot
docker run --rm -v "${root}:/app:ro" -w /app node:22-alpine node --test @Pattern
exit $LASTEXITCODE
