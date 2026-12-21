param([Parameter(Mandatory=$true)][string]$Atlas)
# Package generated artwork into the engine's native tile resolution.
# No palette conversion: grass fills use the map's existing source tile.
Add-Type -AssemblyName System.Drawing
$dest = $PSScriptRoot
New-Item -ItemType Directory -Force -Path $dest | Out-Null
$source = [System.Drawing.Bitmap]::new((Resolve-Path -LiteralPath $Atlas).Path)
$names = @('rim-nw','rim-n','rim-ne','grass','rim-w','rim-e','grass-b','rock','face-upper-left','face-upper','face-upper-right','stairs-upper','face-lower-left','face-lower','face-lower-right','stairs-lower')
try {
  for ($i=0; $i -lt $names.Count; $i++) {
    $tile = [System.Drawing.Bitmap]::new(32,32)
    $g = [System.Drawing.Graphics]::FromImage($tile)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
    $left = [int][Math]::Round(($i % 4) * $source.Width / 4)
    $top = [int][Math]::Round([Math]::Floor($i / 4) * $source.Height / 4)
    $right = [int][Math]::Round((($i % 4) + 1) * $source.Width / 4)
    $bottom = [int][Math]::Round(([Math]::Floor($i / 4) + 1) * $source.Height / 4)
    $g.DrawImage($source, [System.Drawing.Rectangle]::new(0,0,32,32), $left,$top,($right-$left),($bottom-$top),[System.Drawing.GraphicsUnit]::Pixel)
    $tile.Save((Join-Path $dest ($names[$i]+'.png')))
    $g.Dispose(); $tile.Dispose()
  }
} finally { $source.Dispose() }
foreach ($name in @('grass','grass-b')) {
  Copy-Item -LiteralPath (Join-Path (Split-Path $dest -Parent) 'grass-meadow.png') -Destination (Join-Path $dest ($name+'.png')) -Force
}
$packed = [System.Drawing.Bitmap]::new(128,128)
$graphics = [System.Drawing.Graphics]::FromImage($packed)
for ($i=0; $i -lt $names.Count; $i++) {
  $piece = [System.Drawing.Bitmap]::new((Join-Path $dest ($names[$i]+'.png')))
  $graphics.DrawImageUnscaled($piece, ($i % 4)*32, [int][Math]::Floor($i/4)*32)
  $piece.Dispose()
}
$packed.Save((Join-Path $dest 'atlas-32.png'))
$graphics.Dispose(); $packed.Dispose()
$manifest = [ordered]@{ tileSize=32; columns=4; rows=4; tiles=$names }
$manifest | ConvertTo-Json | Set-Content (Join-Path $dest 'tileset.json')
# A repeat/corner check assembled from the final native tiles, not source art.
$preview = [System.Drawing.Bitmap]::new(288,192)
$graphics = [System.Drawing.Graphics]::FromImage($preview)
for ($r=0; $r -lt 6; $r++) { for ($c=0; $c -lt 9; $c++) {
  if ($r -ge 4) {
    $level = if ($r -eq 4) { 'upper' } else { 'lower' }
    $suffix = if ($c -eq 0) { '-left' } elseif ($c -eq 8) { '-right' } else { '' }
    $name = if ($c -eq 4) { 'stairs-'+$level } else { 'face-'+$level+$suffix }
  } elseif ($r -eq 0) {
    $name = if ($c -eq 0) { 'rim-nw' } elseif ($c -eq 8) { 'rim-ne' } else { 'rim-n' }
  } else {
    $name = if ($c -eq 0) { 'rim-w' } elseif ($c -eq 8) { 'rim-e' } else { 'grass' }
  }
  $piece = [System.Drawing.Bitmap]::new((Join-Path $dest ($name+'.png')))
  $graphics.DrawImageUnscaled($piece,$c*32,$r*32)
  $piece.Dispose()
} }
$preview.Save((Join-Path $dest 'assembly-preview.png'))
$graphics.Dispose(); $preview.Dispose()
