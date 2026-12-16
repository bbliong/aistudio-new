# Run from repository root after rendering the full Blender timeline.
param([string]$Ffmpeg = 'ffmpeg', [switch]$Cats, [switch]$Locomotion, [switch]$Props, [switch]$Interaction, [switch]$Acting)
$ErrorActionPreference='Stop'
$ff=$Ffmpeg
$dir="characters/popo/gerak-fisik"
$cache='out/gerak65/aksi'
$name='Popo_Fisik'
if ($Cats) {
    $dir='characters/popo/gerak-kucing'
    $cache='out/gerak65/kucing'
    $name='Popo_Kucing'
} elseif ($Locomotion) {
    $dir='characters/popo/gerak-lari'
    $cache='out/gerak65/lari'
    $name='Popo_Lari'
} elseif ($Props) {
    $dir='characters/popo/gerak-benda'
    $cache='out/gerak65/benda'
    $name='Popo_Benda'
} elseif ($Interaction) {
    $dir='characters/popo/gerak-interaksi'
    $cache='out/gerak65/interaksi'
    $name='Popo_Interaksi'
} elseif ($Acting) {
    $dir='characters/popo/gerak-akting'
    $cache='out/gerak65/akting'
    $name='Popo_Akting'
}
$shots=Get-Content "$dir/gerak.json" -Raw -Encoding utf8 | ConvertFrom-Json
1..$shots[-1].end | ForEach-Object {
    $img = "$cache/full/pose_{0:000}.png" -f $_
    if (!(Test-Path -LiteralPath $img)) { throw "Frame hilang $img" }
}
$opts=@('-c:v','libx264','-crf','15','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','-an')
& $ff -v error -y -framerate 24 -start_number 1 -i "$cache/full/pose_%03d.png" -frames:v $shots[-1].end @opts "$dir/$name.mp4"
if ($LASTEXITCODE) { throw 'Gagal ekspor semua gerak.' }
$shots.qaFrames | ForEach-Object { "file 'full/pose_{0:000}.png'" -f $_ } | Set-Content -Path "$cache/poses.txt" -Encoding ascii
& $ff -v error -y -f concat -safe 0 -i "$cache/poses.txt" -vf "scale=320:240,tile=6x$($shots.Count):padding=3:color=white" -frames:v 1 -update 1 "$dir/Pose.png"
if ($LASTEXITCODE) { throw 'Gagal ekspor lembar pose.' }
if ($Cats) {
    & $ff -v error -y -i "$dir/$name.mp4" -vf "select='eq(n,32)+eq(n,101)+eq(n,170)+eq(n,269)',scale=328:246,tile=4x1:padding=3:color=white" -frames:v 1 -update 1 "$dir/Ringkas.png"
    if ($LASTEXITCODE) { throw 'Gagal ekspor ringkasan.' }
    return
}
if ($Locomotion -or $Props -or $Interaction -or $Acting) {
    return
}
& $ff -v error -y -framerate 24 -start_number $shots[-1].start -i "$cache/full/pose_%03d.png" -frames:v ($shots[-1].end-$shots[-1].start+1) @opts "$dir/Popo_Empat_Kaki.mp4"
if ($LASTEXITCODE) { throw 'Gagal ekspor gerak kucing.' }
& $ff -v error -y -i "$dir/Popo_Empat_Kaki.mp4" -vf "select='eq(n,11)+eq(n,64)+eq(n,80)+eq(n,135)',scale=328:246,tile=4x1:padding=3:color=white" -frames:v 1 -update 1 "$dir/Empat_Kaki.png"
if ($LASTEXITCODE) { throw 'Gagal ekspor pose empat kaki.' }
