<#
.SYNOPSIS
    Serveur local de Wazo : nginx:alpine dans Docker, sur http://localhost:8080.

.DESCRIPTION
    Sert la racine du projet en LECTURE SEULE dans un conteneur nomme
    'wazo-dev' (configuration : tools/nginx-dev.conf, sans cache navigateur :
    un module JS ou un sprite reconstruit est visible au rechargement).

    Idempotent : si le serveur tourne deja sur ce dossier avec les memes
    options, le script ne fait rien. S'il est arrete, ou s'il sert un autre
    dossier (autre worktree) ou un autre port, il est recree.

    NB : fichier en ASCII (PowerShell 5.1 lit les .ps1 sans BOM en ANSI).

.PARAMETER Stop
    Arrete et supprime le conteneur.

.PARAMETER Port
    Port local (defaut : 8080).

.PARAMETER Lan
    Ecoute aussi sur le reseau local (pour tester sur un telephone en wifi).
    Par defaut, seul ce PC (127.0.0.1) peut joindre le serveur.

.EXAMPLE
    .\tools\serve.ps1
.EXAMPLE
    .\tools\serve.ps1 -Stop
#>
[CmdletBinding()]
param(
    [switch]$Stop,
    [int]$Port = 8080,
    [switch]$Lan
)

# 'Continue' : en PowerShell 5.1, la sortie stderr normale de docker
# (progression d'un pull...) deviendrait une erreur fatale avec 'Stop'.
$ErrorActionPreference = 'Continue'

$name = 'wazo-dev'
$image = 'nginx:alpine'
$root = Split-Path -Parent $PSScriptRoot
$conf = Join-Path $PSScriptRoot 'nginx-dev.conf'
# Empreinte de la configuration voulue, posee en label sur le conteneur.
$wanted = "wazo.cfg=$root|$Port|$([bool]$Lan)"

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "[!] Commande docker introuvable : Docker Desktop est-il installe ?" -ForegroundColor Red
    exit 1
}

# Etat du conteneur : "<state>|<labels>" (vide s'il n'existe pas).
$global:LASTEXITCODE = 0
$state = docker ps -a --filter 'name=^wazo-dev$' --format '{{.State}}|{{.Labels}}'
if ($LASTEXITCODE -ne 0) {
    Write-Host "[!] Docker ne repond pas : lancer Docker Desktop, puis recommencer." -ForegroundColor Red
    exit 1
}
$state = "$state"

if ($Stop) {
    if ($state) {
        docker rm -f $name | Out-Null
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        Write-Host "[ok] Serveur $name arrete." -ForegroundColor Green
    } else {
        Write-Host "[ok] Aucun serveur $name en cours." -ForegroundColor DarkGray
    }
    exit 0
}

$url = "http://localhost:$Port"
if ($state.StartsWith('running|') -and $state.Contains($wanted)) {
    Write-Host "[ok] Deja lance : $url   (arret : .\tools\serve.ps1 -Stop)" -ForegroundColor Green
    exit 0
}

if ($state) {
    # Arrete, ou lance sur un autre dossier / port : on repart de zero.
    docker rm -f $name | Out-Null
}

$publish = "127.0.0.1:${Port}:80"
if ($Lan) { $publish = "${Port}:80" }

docker run -d --name $name --label $wanted -p $publish `
    --mount "type=bind,source=$root,target=/usr/share/nginx/html,readonly" `
    --mount "type=bind,source=$conf,target=/etc/nginx/conf.d/default.conf,readonly" `
    $image | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[!] Echec du lancement (port $Port deja pris ? autre port : -Port 8081)." -ForegroundColor Red
    exit 1
}

Write-Host "[ok] Wazo : $url   (arret : .\tools\serve.ps1 -Stop)" -ForegroundColor Green
Write-Host "     Dossier servi (lecture seule) : $root" -ForegroundColor DarkGray
if ($Lan) {
    Write-Host "     Depuis le telephone : http://<adresse IPv4 de ce PC>:$Port (voir ipconfig)" -ForegroundColor DarkGray
}
exit 0
