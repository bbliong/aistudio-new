# Build a disposable copy with the same paths that profiles.py resolves.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z][a-z0-9_]*$')][string]$Id,
    [string]$Blender = 'blender'
)
$ErrorActionPreference = 'Stop'
$Id = $Id.ToLowerInvariant()
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../../../..')).Path
$exe = (Get-Command $Blender -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$work = Join-Path $root ("out/halo_cats/trial-$Id-" + [guid]::NewGuid().ToString('N'))
$tools = Join-Path $work 'blender/tools/halo_cats'
$source = Join-Path $work 'blender/characters/popo'
$target = Join-Path $work "blender/characters/$Id"
$sharedTarget = Join-Path $work "shared/characters/$Id"
$preview = Join-Path $work 'preview'
Write-Host "Folder uji $work"
foreach ($folder in @($tools, $source, $target, $sharedTarget, $preview)) {
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
}
Get-ChildItem -LiteralPath (Join-Path $root 'blender/tools/halo_cats') -File -Filter '*.py' |
    Copy-Item -Destination $tools
foreach ($file in 'Popo_Halo.blend','Body.png','Body_Outline.png','Popo_Eye.png','eye_outline.png') {
    Copy-Item -LiteralPath (Join-Path $root "blender/characters/popo/$file") -Destination $source
}
$profileFile = Join-Path $root "shared/characters/$Id/character-full.json"
if (Test-Path -LiteralPath $profileFile -PathType Leaf) {
    Copy-Item -LiteralPath $profileFile -Destination $sharedTarget
}
function Invoke-CatBlender([string]$ScriptName, [string[]]$Options) {
    $scriptPath = Join-Path $tools $ScriptName
    & $exe -b --factory-startup --disable-autoexec --python-exit-code 1 -P $scriptPath -- @Options
    if ($LASTEXITCODE -ne 0) { throw "Gagal pada $ScriptName $Options" }
}
Invoke-CatBlender 'build.py' @($Id)
Invoke-CatBlender 'poses.py' @($Id)
Invoke-CatBlender 'render.py' @('check',$preview,$Id)
Invoke-CatBlender 'render.py' @('preview',$preview,$Id)
foreach ($frame in 1,35,133) {
    if (-not (Test-Path -LiteralPath (Join-Path $preview "$Id$frame.png") -PathType Leaf)) {
        throw "Pratinjau frame $frame tidak ditemukan"
    }
}
Write-Host "Paket uji $target/halo"
Write-Host "Pratinjau $preview"
