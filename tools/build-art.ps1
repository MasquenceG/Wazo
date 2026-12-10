<#
.SYNOPSIS
    Construit les sprites de Wazo depuis leurs sources Aseprite texte (art/**/*.pxs).

.DESCRIPTION
    Pour chaque source art/**/<id>.pxs (hors fichiers inclus, dont le nom
    commence par '_', ex. _palette_wazo.pxs) :
      1. lit le .pxs, en suivant ses 'include', et en extrait 'size', 'frame'
         et 'tag' (meme grammaire que aseprite/scripts/build.lua : une erreur
         de syntaxe est signalee ici avant meme de lancer Docker) ;
      2. le construit avec ase.ps1 (Aseprite dans Docker) : art/build/<id>.png
         (+ .aseprite, .gif) et l'apercu agrandi art/preview/<id>_apercu.png ;
      3. verifie la planche (largeur = frameW x nombre de frames) et la copie
         dans assets/sprites/<id>.png ;
      4. ecrit assets/sprites/<id>.json (format de docs/TECH.md, indices a
         partir de 0) ;
    puis regenere assets/manifest.json avec les ids presents dans
    assets/sprites/ (PNG + JSON), tries.

    Identifiant = nom du fichier sans .pxs : art/bird/bird.pxs -> bird,
    art/bg/bg.garden.pxs -> bg.garden. Minuscules, chiffres, '.', '-', '_'
    (GitHub Pages est sensible a la casse, Windows non : on impose les
    minuscules pour ne jamais avoir un jeu qui marche en local et pas en
    ligne).

    Documentation du pipeline : docs/ASSETS.md.

    NB : ce fichier reste en ASCII (pas d'accents) : PowerShell 5.1 lit les
    .ps1 sans BOM en ANSI.

.PARAMETER Only
    Ne traite que le sprite <id>.

.PARAMETER Clean
    Vide assets/sprites/ (sauf .gitkeep) avant de construire. Avec -Only, ne
    supprime que <id>.png et <id>.json.

.PARAMETER NoBuild
    Ne lance pas Aseprite : regenere seulement les JSON et le manifest. Sert a
    verifier la syntaxe des .pxs et le JSON produit sans Docker.

.PARAMETER ArtDir
    Dossier des sources (defaut : <racine>\art). Les sorties intermediaires
    vont dans <ArtDir>\build et <ArtDir>\preview.

.PARAMETER AssetsDir
    Dossier des assets servis au joueur (defaut : <racine>\assets).

.PARAMETER Ase
    Chemin de ase.ps1 (defaut : installation pixel-art de cette machine).

.EXAMPLE
    .\tools\build-art.ps1
    Construit tous les sprites et regenere le manifest.

.EXAMPLE
    .\tools\build-art.ps1 -Only bird
    Ne reconstruit que l'oiseau.

.EXAMPLE
    .\tools\build-art.ps1 -NoBuild
    Verifie les .pxs et regenere JSON + manifest, sans Docker.
#>
[CmdletBinding()]
param(
    [string]$Only,
    [switch]$Clean,
    [switch]$NoBuild,
    [string]$ArtDir,
    [string]$AssetsDir,
    [string]$Ase = 'C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1'
)

Set-StrictMode -Version 2.0
# 'Stop' pour notre propre logique ; on repasse en 'Continue' autour des appels
# docker / ase.ps1 : en PowerShell 5.1, la sortie stderr normale d'un
# programme natif devient une erreur et ferait avorter le script.
$ErrorActionPreference = 'Stop'

# Fichiers ecrits en UTF-8 SANS BOM.
$Utf8NoBom = New-Object System.Text.UTF8Encoding $false

# Blancs au sens de Lua (%s) : on decoupe les lignes exactement comme build.lua.
$LuaSpace = [char[]]@([char]32, [char]9, [char]10, [char]11, [char]12, [char]13)

# Identifiant de sprite autorise.
$IdPattern = '^[a-z0-9]+([._-][a-z0-9]+)*$'

$AniDirs = @('forward', 'reverse', 'pingpong')

# ---------------------------------------------------------------------------
# Utilitaires
# ---------------------------------------------------------------------------

function Get-FullPath([string]$Path) {
    # Relatif au dossier courant de PowerShell (et non a celui du processus,
    # que [IO.Path]::GetFullPath utiliserait).
    return $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Path)
}

function Write-TextFile([string]$Path, [string]$Text) {
    [IO.File]::WriteAllText($Path, $Text, $Utf8NoBom)
}

function ConvertTo-JsonString([string]$Value) {
    # Chaine JSON echappee (les noms de frames/tags n'ont pas d'espaces, mais
    # on reste correct quoi qu'il arrive).
    $e = $Value.Replace('\', '\\').Replace('"', '\"')
    $e = [regex]::Replace($e, '[\x00-\x1f]', [System.Text.RegularExpressions.MatchEvaluator] {
            param($m) '\u{0:x4}' -f [int][char]$m.Value
        })
    return '"' + $e + '"'
}

function Get-PngSize([string]$Path) {
    # Largeur / hauteur lues dans l'en-tete IHDR (octets 16-23, gros-boutiste).
    $fs = [IO.File]::OpenRead($Path)
    try {
        $b = New-Object byte[] 24
        $n = $fs.Read($b, 0, 24)
    } finally {
        $fs.Dispose()
    }
    if ($n -lt 24 -or $b[0] -ne 0x89 -or $b[1] -ne 0x50 -or $b[2] -ne 0x4E -or $b[3] -ne 0x47) {
        throw "PNG invalide : $Path"
    }
    $w = ([int]$b[16] -shl 24) -bor ([int]$b[17] -shl 16) -bor ([int]$b[18] -shl 8) -bor [int]$b[19]
    $h = ([int]$b[20] -shl 24) -bor ([int]$b[21] -shl 16) -bor ([int]$b[22] -shl 8) -bor [int]$b[23]
    return [pscustomobject]@{ Width = $w; Height = $h }
}

# ---------------------------------------------------------------------------
# Lecture d'un .pxs (portage de read_lines / parse de build.lua)
# ---------------------------------------------------------------------------

function Resolve-IncludePath([string]$Include, [string]$BaseDir, [string]$Where) {
    # build.lua tourne sous Linux : chemin relatif au fichier qui inclut, avec
    # des '/'. Un chemin commencant par '/' est un chemin du conteneur ; seul
    # /host/<lecteur>/... (= <lecteur>:\...) a un sens cote Windows.
    if ($Include.Contains('\')) {
        throw "$Where : include '$Include' : utiliser '/' comme separateur (Aseprite tourne sous Linux)"
    }
    if ($Include -cmatch '^/host/([a-zA-Z])/(.*)$') {
        return ($Matches[1].ToUpperInvariant() + ':\' + $Matches[2].Replace('/', '\'))
    }
    if ($Include.StartsWith('/') -or $Include -match '^[A-Za-z]:') {
        throw "$Where : include '$Include' : chemin absolu non supporte, utiliser un chemin relatif"
    }
    return [IO.Path]::GetFullPath([IO.Path]::Combine($BaseDir, $Include.Replace('/', '\')))
}

function Read-PxsLines {
    # Lignes du fichier, 'include' developpes recursivement (chemins relatifs
    # au fichier qui inclut). Chaque ligne garde son origine "fichier:ligne".
    param(
        [string]$Path,
        [System.Collections.Generic.List[object]]$Into,
        [System.Collections.Generic.HashSet[string]]$Stack
    )
    $full = [IO.Path]::GetFullPath($Path)
    $key = $full.ToLowerInvariant()
    if (-not $Stack.Add($key)) { throw "include en boucle : $full" }
    $leaf = [IO.Path]::GetFileName($full)
    $dir = [IO.Path]::GetDirectoryName($full)

    $n = 0
    foreach ($raw in [IO.File]::ReadAllLines($full, $Utf8NoBom)) {
        $n++
        $line = $raw
        if ($n -eq 1 -and $line.Length -gt 0 -and $line[0] -eq [char]0xFEFF) { $line = $line.Substring(1) }
        $where = "${leaf}:$n"
        # Comme build.lua : un 'include' est developpe ou qu'il soit.
        if ($line -cmatch '^\s*include\s+(.*?)\s*$') {
            $inc = Resolve-IncludePath $Matches[1] $dir $where
            if (-not [IO.File]::Exists($inc)) { throw "$where : fichier inclus introuvable : $inc" }
            Read-PxsLines -Path $inc -Into $Into -Stack $Stack
        } else {
            $Into.Add([pscustomobject]@{ Text = $line; Where = $where })
        }
    }
    [void]$Stack.Remove($key)
}

function ConvertFrom-PxsLines([System.Collections.Generic.List[object]]$Lines) {
    # Meme grammaire et memes erreurs que build.lua ; on ne garde que ce dont
    # le JSON a besoin (taille, frames, tags) et le nom de sortie ('name').
    # Dictionnaires sensibles a la casse ('K' et 'k' sont deux couleurs).
    $palette = [System.Collections.Generic.Dictionary[string, string]]::new()
    $doc = [pscustomobject]@{
        Width      = $null
        Height     = $null
        Name       = $null
        Frames     = [System.Collections.Generic.List[object]]::new()
        Tags       = [System.Collections.Generic.List[object]]::new()
        Palette    = $palette
        # Calques du bas vers le haut, dans l'ordre d'apparition (comme build.lua).
        LayerOrder = [System.Collections.Generic.List[string]]::new()
    }
    $mode = $null     # 'palette' ou $null
    $frame = $null    # frame en cours
    $grid = $null     # calque en cours de lecture : Layer, Rows, Where

    # Ferme le calque en cours (appele par dot-sourcing : modifie $grid ici).
    $closeGrid = {
        if ($null -ne $grid) {
            if ($grid.Rows.Count -ne $doc.Height) {
                throw "$($grid.Where) : calque '$($grid.Layer)' a $($grid.Rows.Count) lignes, $($doc.Height) attendues"
            }
            $frame.Layers[$grid.Layer] = $grid.Rows
            $grid = $null
        }
    }
    $checkRow = {
        param($Row, $Where)
        foreach ($c in $Row.ToCharArray()) {
            if (-not $palette.ContainsKey([string]$c)) { throw "$Where : caractere '$c' absent de la palette" }
        }
    }

    foreach ($l in $Lines) {
        $where = $l.Where
        $trimmed = $l.Text.Trim($LuaSpace)

        if ($null -ne $grid -and $grid.Rows.Count -lt $doc.Height) {
            # Ligne de grille : prise telle quelle (un commentaire ou une
            # ligne vide au milieu d'un calque est une erreur, comme dans build.lua).
            if ($trimmed.Length -ne $doc.Width) {
                throw "$where : ligne de $($trimmed.Length) caracteres, $($doc.Width) attendus (calque '$($grid.Layer)')"
            }
            & $checkRow $trimmed $where
            $grid.Rows.Add($trimmed)
            if ($grid.Rows.Count -eq $doc.Height) { . $closeGrid }
            continue
        }

        if ($trimmed -eq '' -or $trimmed.StartsWith('#')) { continue }   # vide ou commentaire

        [void]($trimmed -cmatch '^(\S+)\s*(.*)$')
        $cmd = $Matches[1]
        $rest = $Matches[2]

        if ($cmd -ceq 'size') {
            if ($rest -cnotmatch '^([0-9]+)\s+([0-9]+)$') { throw "$where : 'size <largeur> <hauteur>'" }
            $doc.Width = [int]$Matches[1]
            $doc.Height = [int]$Matches[2]
            if ($doc.Width -lt 1 -or $doc.Height -lt 1) { throw "$where : taille nulle" }
            $mode = $null
        } elseif ($cmd -ceq 'name') {
            $doc.Name = $rest
            $mode = $null
        } elseif ($cmd -ceq 'scale') {
            if ($rest -cnotmatch '^[0-9]+(\.[0-9]+)?$') { throw "$where : 'scale <n>'" }
            $mode = $null
        } elseif ($cmd -ceq 'palette') {
            $mode = 'palette'
        } elseif ($cmd -ceq 'frame') {
            . $closeGrid
            $mode = $null
            if ($rest -cnotmatch '^(\S+)\s*([0-9]*)\s*=?\s*(\S*)$') {
                throw "$where : 'frame <nom> [duree_ms] [= frame_source]'"
            }
            $fname = $Matches[1]
            $dur = $Matches[2]
            $from = $Matches[3]
            $ms = 100   # defaut de build.lua
            if ($dur -ne '') { $ms = [int]$dur }
            if ($ms -lt 1) { throw "$where : frame '$fname' : duree nulle" }
            $layers = [System.Collections.Generic.Dictionary[string, object]]::new()
            if ($from -ne '') {
                $src = $null
                foreach ($f in $doc.Frames) { if ($f.Name -ceq $from) { $src = $f } }
                if ($null -eq $src) { throw "$where : frame source '$from' inconnue" }
                foreach ($k in $src.Layers.Keys) { $layers[$k] = $src.Layers[$k] }
            }
            $frame = [pscustomobject]@{ Name = $fname; Ms = $ms; Layers = $layers; Where = $where }
            $doc.Frames.Add($frame)
        } elseif ($cmd -ceq 'layer') {
            $mode = $null
            if ($null -eq $frame) { throw "$where : 'layer' avant tout 'frame'" }
            if ($null -eq $doc.Width) { throw "$where : 'size' doit preceder la premiere frame" }
            . $closeGrid
            if (-not $doc.LayerOrder.Contains($rest)) { $doc.LayerOrder.Add($rest) }
            $grid = @{ Layer = $rest; Rows = [System.Collections.Generic.List[string]]::new(); Where = $where }
        } elseif ($cmd -ceq 'tag') {
            $mode = $null
            if ($rest -cnotmatch '^(\S+)\s+([0-9]+)\s+([0-9]+)\s*(\S*)$') {
                throw "$where : 'tag <nom> <de> <a> [forward|reverse|pingpong]'"
            }
            $tag = [pscustomobject]@{
                Name = $Matches[1]; From = [int]$Matches[2]; To = [int]$Matches[3]; Dir = $Matches[4]; Where = $where
            }
            if ($tag.Dir -ne '' -and $AniDirs -cnotcontains $tag.Dir) {
                throw "$where : sens d'animation '$($tag.Dir)' inconnu (forward, reverse ou pingpong)"
            }
            $doc.Tags.Add($tag)
        } elseif ($mode -eq 'palette') {
            # '<car> <couleur>', suivi eventuellement d'un commentaire '# ...'
            $ok = $trimmed -cmatch '^(\S)\s+(\S+)\s*(.*)$'
            if (-not $ok -or ($Matches[3] -ne '' -and -not $Matches[3].StartsWith('#'))) {
                throw "$where : entree de palette attendue : '<caractere> <#rrggbb>'"
            }
            $ch = $Matches[1]
            $col = $Matches[2]
            if ($col -cne 'transparent' -and $col -cne 'none' -and $col -notmatch '^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$') {
                throw "$where : couleur invalide '$col' (attendu #rrggbb, #rrggbbaa ou transparent)"
            }
            $palette[$ch] = $col
        } elseif ($null -ne $frame -and $null -ne $doc.Width -and $trimmed.Length -eq $doc.Width) {
            # Grille directement sous 'frame', sans ligne 'layer' : calque 'main'.
            . $closeGrid
            if (-not $doc.LayerOrder.Contains('main')) { $doc.LayerOrder.Add('main') }
            $grid = @{ Layer = 'main'; Rows = [System.Collections.Generic.List[string]]::new(); Where = $where }
            & $checkRow $trimmed $where
            $grid.Rows.Add($trimmed)
            if ($doc.Height -eq 1) { . $closeGrid }
        } else {
            throw "$where : ligne incomprise : $trimmed"
        }
    }
    . $closeGrid

    if ($null -eq $doc.Width) { throw "'size' manquant" }
    if ($doc.Frames.Count -eq 0) { throw "aucune frame" }
    foreach ($f in $doc.Frames) {
        if ($f.Layers.Count -eq 0) { throw "$($f.Where) : frame '$($f.Name)' vide" }
    }
    $tagNames = [System.Collections.Generic.HashSet[string]]::new()
    foreach ($t in $doc.Tags) {
        if ($t.From -lt 1 -or $t.To -gt $doc.Frames.Count -or $t.From -gt $t.To) {
            throw "$($t.Where) : tag '$($t.Name)' hors des frames 1..$($doc.Frames.Count)"
        }
        # Un tag = une animation du jeu : un doublon est forcement une erreur.
        if (-not $tagNames.Add($t.Name)) { throw "$($t.Where) : tag '$($t.Name)' en double" }
    }
    return $doc
}

function Test-AnchorMarkers($Doc) {
    # Pixels marqueurs d'ancrage (docs/TECH.md) : au plus UN pixel #00ff00
    # (tete) et UN pixel #00ffff (cou) par frame, une fois les calques
    # empiles. Un marqueur cache par un calque superieur ne compte pas.
    $kinds = [System.Collections.Generic.Dictionary[string, string]]::new()
    $transparent = [System.Collections.Generic.HashSet[string]]::new()
    foreach ($ch in $Doc.Palette.Keys) {
        $v = $Doc.Palette[$ch].ToLowerInvariant()
        if ($v -eq 'transparent' -or $v -eq 'none' -or ($v.Length -eq 9 -and $v.EndsWith('00'))) { [void]$transparent.Add($ch) }
        elseif ($v -eq '#00ff00' -or $v -eq '#00ff00ff') { $kinds[$ch] = 'tete (#00ff00)' }
        elseif ($v -eq '#00ffff' -or $v -eq '#00ffffff') { $kinds[$ch] = 'cou (#00ffff)' }
    }
    if ($kinds.Count -eq 0) { return }
    $markerChars = [char[]]@($kinds.Keys | ForEach-Object { $_[0] })

    foreach ($f in $Doc.Frames) {
        $counts = @{}
        $layers = @($Doc.LayerOrder | Where-Object { $f.Layers.ContainsKey($_) })
        for ($li = 0; $li -lt $layers.Count; $li++) {
            $rows = $f.Layers[$layers[$li]]
            for ($y = 0; $y -lt $rows.Count; $y++) {
                $x = $rows[$y].IndexOfAny($markerChars)
                while ($x -ge 0) {
                    $ch = [string]$rows[$y][$x]
                    $covered = $false
                    for ($up = $li + 1; $up -lt $layers.Count; $up++) {
                        if (-not $transparent.Contains([string]$f.Layers[$layers[$up]][$y][$x])) { $covered = $true; break }
                    }
                    if (-not $covered) { $counts[$kinds[$ch]] = 1 + [int]$counts[$kinds[$ch]] }
                    $x = $rows[$y].IndexOfAny($markerChars, $x + 1)
                }
            }
        }
        foreach ($k in $counts.Keys) {
            if ($counts[$k] -gt 1) {
                throw "$($f.Where) : frame '$($f.Name)' : $($counts[$k]) pixels marqueurs $k, un seul autorise (docs/TECH.md)"
            }
        }
    }
}

function Read-Pxs([string]$Path) {
    $lines = [System.Collections.Generic.List[object]]::new()
    Read-PxsLines -Path $Path -Into $lines -Stack ([System.Collections.Generic.HashSet[string]]::new())
    return ConvertFrom-PxsLines $lines
}

# ---------------------------------------------------------------------------
# Sorties
# ---------------------------------------------------------------------------

function ConvertTo-SpriteJson($Doc) {
    # Format de docs/TECH.md. Indices des tags : 1-based dans le .pxs,
    # 0-based dans le JSON. Sens par defaut : forward.
    $out = [System.Collections.Generic.List[string]]::new()
    $out.Add('{')
    $out.Add('  "frameW": ' + $Doc.Width + ',')
    $out.Add('  "frameH": ' + $Doc.Height + ',')
    $items = @($Doc.Frames | ForEach-Object {
            '    { "name": ' + (ConvertTo-JsonString $_.Name) + ', "ms": ' + $_.Ms + ' }'
        })
    $out.Add('  "frames": [')
    $out.Add($items -join ",`n")
    $out.Add('  ],')
    if ($Doc.Tags.Count -eq 0) {
        $out.Add('  "tags": []')
    } else {
        $items = @($Doc.Tags | ForEach-Object {
                $dir = 'forward'
                if ($_.Dir -ne '') { $dir = $_.Dir }
                '    { "name": ' + (ConvertTo-JsonString $_.Name) + ', "from": ' + ($_.From - 1) +
                ', "to": ' + ($_.To - 1) + ', "dir": ' + (ConvertTo-JsonString $dir) + ' }'
            })
        $out.Add('  "tags": [')
        $out.Add($items -join ",`n")
        $out.Add('  ]')
    }
    $out.Add('}')
    return ($out -join "`n") + "`n"
}

function Update-Manifest {
    # assets/manifest.json = ids ayant a la fois <id>.png et <id>.json, tries
    # (ordre ordinal : stable quelle que soit la langue de la machine).
    $ids = [System.Collections.Generic.List[string]]::new()
    foreach ($png in @(Get-ChildItem -LiteralPath $SpritesDir -File -Filter '*.png' | Where-Object { $_.Extension -eq '.png' })) {
        $id = [IO.Path]::GetFileNameWithoutExtension($png.Name)
        if (Test-Path -LiteralPath (Join-Path $SpritesDir "$id.json")) { $ids.Add($id) }
        else { Write-Host "[!] $($png.Name) sans $id.json : ignore du manifest" -ForegroundColor Yellow }
    }
    foreach ($json in @(Get-ChildItem -LiteralPath $SpritesDir -File -Filter '*.json' | Where-Object { $_.Extension -eq '.json' })) {
        $id = [IO.Path]::GetFileNameWithoutExtension($json.Name)
        if (-not (Test-Path -LiteralPath (Join-Path $SpritesDir "$id.png"))) {
            Write-Host "[!] $($json.Name) sans $id.png : ignore du manifest" -ForegroundColor Yellow
        }
    }
    $sorted = $ids.ToArray()
    [Array]::Sort($sorted, [StringComparer]::Ordinal)
    if ($sorted.Length -eq 0) {
        $text = '{ "sprites": [] }' + "`n"
    } else {
        $lines = @($sorted | ForEach-Object { '    ' + (ConvertTo-JsonString $_) })
        $text = "{`n  `"sprites`": [`n" + ($lines -join ",`n") + "`n  ]`n}`n"
    }
    Write-TextFile $ManifestPath $text
    return , $sorted
}

# ---------------------------------------------------------------------------
# Docker / Aseprite
# ---------------------------------------------------------------------------

function Test-AsepriteReady {
    if (-not (Test-Path -LiteralPath $Ase -PathType Leaf)) {
        Write-Host "[!] ase.ps1 introuvable : $Ase (option -Ase pour un autre emplacement)" -ForegroundColor Red
        return $false
    }
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Host "[!] Commande docker introuvable : Docker Desktop est-il installe ?" -ForegroundColor Red
        return $false
    }
    $compose = Join-Path (Split-Path -Parent $Ase) 'docker-compose.yml'
    $prev = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        # 'image ls -q' et non 'image inspect' : avec le magasin containerd de
        # Docker Desktop, inspect peut repondre "No such image" a tort.
        $global:LASTEXITCODE = 0
        $id = docker image ls -q pixelart-aseprite
        $code = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prev
    }
    if ($code -ne 0) {
        Write-Host "[!] Docker ne repond pas (code $code) : lancer Docker Desktop, puis recommencer." -ForegroundColor Red
        return $false
    }
    if (-not $id) {
        Write-Host "[!] Image Docker 'pixelart-aseprite' absente. La construire une fois (~5-20 min) :" -ForegroundColor Red
        Write-Host "    docker compose -f `"$compose`" build aseprite" -ForegroundColor Yellow
        Write-Host "    (ou -NoBuild pour ne regenerer que les JSON et le manifest)" -ForegroundColor DarkGray
        return $false
    }
    return $true
}

function Invoke-AseBuild([string]$Source) {
    # Renvoie le code de sortie de ase.ps1 ; sa sortie est affichee, indentee.
    $prev = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $global:LASTEXITCODE = 0
        & $Ase build $Source --out $BuildDir --preview $PreviewDir | ForEach-Object { Write-Host "    $_" }
        return $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prev
    }
}

# ---------------------------------------------------------------------------
# Programme principal
# ---------------------------------------------------------------------------

$ProjectRoot = Split-Path -Parent $PSScriptRoot
if (-not $ArtDir) { $ArtDir = Join-Path $ProjectRoot 'art' }
if (-not $AssetsDir) { $AssetsDir = Join-Path $ProjectRoot 'assets' }
$ArtDir = (Get-FullPath $ArtDir).TrimEnd('\')
$AssetsDir = (Get-FullPath $AssetsDir).TrimEnd('\')
$SpritesDir = Join-Path $AssetsDir 'sprites'
$ManifestPath = Join-Path $AssetsDir 'manifest.json'
$BuildDir = Join-Path $ArtDir 'build'
$PreviewDir = Join-Path $ArtDir 'preview'

if (-not (Test-Path -LiteralPath $ArtDir -PathType Container)) {
    Write-Host "[!] Dossier des sources introuvable : $ArtDir" -ForegroundColor Red
    exit 1
}
New-Item -ItemType Directory -Force -Path $SpritesDir | Out-Null

# --- 1. Inventaire des sources ----------------------------------------------
$failed = [System.Collections.Generic.List[string]]::new()
$byId = [ordered]@{}
$sources = @(Get-ChildItem -LiteralPath $ArtDir -Recurse -File -Filter '*.pxs' |
        Where-Object {
            $_.Extension -eq '.pxs' -and
            -not $_.Name.StartsWith('_') -and
            -not $_.FullName.StartsWith($BuildDir + '\', [StringComparison]::OrdinalIgnoreCase) -and
            -not $_.FullName.StartsWith($PreviewDir + '\', [StringComparison]::OrdinalIgnoreCase)
        } | Sort-Object FullName)
foreach ($f in $sources) {
    $id = [IO.Path]::GetFileNameWithoutExtension($f.Name)
    $rel = $f.FullName.Substring($ArtDir.Length + 1)
    if ($id -cnotmatch $IdPattern) {
        Write-Host "[erreur] $rel : identifiant '$id' invalide (minuscules, chiffres, '.', '-', '_')" -ForegroundColor Red
        $failed.Add($id)
        continue
    }
    if ($byId.Contains($id)) {
        Write-Host "[erreur] $rel : identifiant '$id' deja pris par $($byId[$id].FullName.Substring($ArtDir.Length + 1))" -ForegroundColor Red
        $failed.Add($id)
        continue
    }
    $byId[$id] = $f
}

if ($Only) {
    if (-not $byId.Contains($Only)) {
        Write-Host "[!] Aucune source pour le sprite '$Only' dans $ArtDir" -ForegroundColor Red
        Write-Host "    Disponibles : $(@($byId.Keys) -join ', ')" -ForegroundColor DarkGray
        exit 1
    }
    $targets = @($Only)
} else {
    $targets = @($byId.Keys)
}

# --- 2. Docker pret ? --------------------------------------------------------
if (-not $NoBuild -and $targets.Count -gt 0) {
    if (-not (Test-AsepriteReady)) { exit 1 }
}

# --- 3. Nettoyage ------------------------------------------------------------
if ($Clean) {
    if ($Only) {
        foreach ($ext in 'png', 'json') {
            $p = Join-Path $SpritesDir "$Only.$ext"
            if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force }
        }
    } else {
        Get-ChildItem -LiteralPath $SpritesDir -File -Force |
            Where-Object { $_.Name -ne '.gitkeep' } |
            Remove-Item -Force
    }
    Write-Host "[ok] assets/sprites nettoye" -ForegroundColor DarkGray
}

# --- 4. Sprites --------------------------------------------------------------
$built = 0
foreach ($id in $targets) {
    $src = $byId[$id]
    Write-Host "== $id  ($($src.FullName.Substring($ArtDir.Length + 1)))" -ForegroundColor Cyan
    try {
        # Lecture d'abord : une erreur de syntaxe est signalee sans lancer Docker.
        $doc = Read-Pxs $src.FullName
        Test-AnchorMarkers $doc
        if ($doc.Frames.Count -gt 1 -and $doc.Tags.Count -eq 0) {
            # Cas typique : .pxs issu de 'ase.ps1 read', qui ne recopie pas les tags.
            Write-Host "    [!] $($doc.Frames.Count) frames mais aucun tag : le jeu ne saura pas les animer (normal seulement pour des frames fixes choisies par index)" -ForegroundColor Yellow
        }
        $expectedW = $doc.Width * $doc.Frames.Count
        $pngOut = Join-Path $SpritesDir "$id.png"

        if (-not $NoBuild) {
            # 'name' dans le .pxs change le nom des fichiers produits par
            # ase.ps1 ; l'id du jeu reste le nom du fichier source.
            $buildName = $src.BaseName
            if ($doc.Name) {
                $buildName = $doc.Name
                if ($doc.Name -cne $id) {
                    Write-Host "    [!] 'name $($doc.Name)' : sortie art/build/$($doc.Name).png, id du jeu = $id" -ForegroundColor Yellow
                }
            }
            $pngBuilt = Join-Path $BuildDir "$buildName.png"
            # On efface l'ancienne sortie : son absence apres coup = echec certain.
            if (Test-Path -LiteralPath $pngBuilt) { Remove-Item -LiteralPath $pngBuilt -Force }

            $code = Invoke-AseBuild $src.FullName
            if ($code -ne 0) { throw "ase.ps1 build a echoue (code $code)" }
            if (-not (Test-Path -LiteralPath $pngBuilt)) { throw "ase.ps1 n'a pas produit $pngBuilt" }

            $size = Get-PngSize $pngBuilt
            if ($size.Width -ne $expectedW -or $size.Height -ne $doc.Height) {
                throw "planche $($size.Width)x$($size.Height), attendu ${expectedW}x$($doc.Height) ($($doc.Frames.Count) frames de $($doc.Width)x$($doc.Height))"
            }
            Copy-Item -LiteralPath $pngBuilt -Destination $pngOut -Force
        } elseif (Test-Path -LiteralPath $pngOut) {
            # Sans build : on signale un PNG existant qui ne correspond plus au .pxs.
            $size = Get-PngSize $pngOut
            if ($size.Width -ne $expectedW -or $size.Height -ne $doc.Height) {
                Write-Host "    [!] $id.png fait $($size.Width)x$($size.Height), le .pxs decrit ${expectedW}x$($doc.Height) : relancer sans -NoBuild" -ForegroundColor Yellow
            }
        } else {
            Write-Host "    [!] pas encore de $id.png dans assets/sprites : absent du manifest tant qu'il n'est pas construit" -ForegroundColor Yellow
        }

        Write-TextFile (Join-Path $SpritesDir "$id.json") (ConvertTo-SpriteJson $doc)
        $tagList = (@($doc.Tags | ForEach-Object { $_.Name }) -join ', ')
        if (-not $tagList) { $tagList = 'aucun' }
        Write-Host ("    [ok] {0}x{1}, {2} frame(s), tags : {3}" -f $doc.Width, $doc.Height, $doc.Frames.Count, $tagList) -ForegroundColor Green
        $built++
    } catch {
        Write-Host "    [erreur] $($_.Exception.Message)" -ForegroundColor Red
        $failed.Add($id)
    }
}

# --- 5. Manifest -------------------------------------------------------------
$listed = Update-Manifest
Write-Host ""
Write-Host ("Manifest : {0} sprite(s) -> {1}" -f $listed.Length, $ManifestPath)
if ($targets.Count -eq 0) { Write-Host "Aucune source .pxs dans $ArtDir" -ForegroundColor DarkGray }
if ($failed.Count -gt 0) {
    Write-Host ("{0} sprite(s) traite(s), {1} en erreur : {2}" -f $built, $failed.Count, ($failed -join ', ')) -ForegroundColor Red
    exit 1
}
Write-Host ("{0} sprite(s) traite(s). Recharger le jeu (Ctrl+F5) pour voir le resultat." -f $built) -ForegroundColor Green
if (-not $NoBuild -and $built -gt 0) { Write-Host "Apercus : $PreviewDir" -ForegroundColor DarkGray }
exit 0
