param([Parameter(Mandatory=$true)][string]$Atlas)
Add-Type -AssemblyName System.Drawing
$dest=$PSScriptRoot
$names=@(
 'terracotta-roof-top-left','terracotta-roof-peak','terracotta-roof-top-right','slate-roof-top-left','slate-roof-peak','slate-roof-top-right',
 'terracotta-roof-eave-left','terracotta-roof-center','terracotta-roof-eave-right','slate-roof-eave-left','slate-roof-center','slate-roof-eave-right',
 'cream-wall-left','cream-upper-window','cream-wall-right','blue-wall-left','blue-upper-window','blue-wall-right',
 'cream-window-planter-left','cream-door','cream-window-planter-right','blue-window-planter-left','blue-door','blue-window-planter-right'
)
$src=[System.Drawing.Bitmap]::new((Resolve-Path -LiteralPath $Atlas).Path)
$packed=[System.Drawing.Bitmap]::new(192,128)
$pg=[System.Drawing.Graphics]::FromImage($packed)
try {
 for($i=0;$i -lt $names.Count;$i++) {
  $left=[int][Math]::Round(($i%6)*$src.Width/6)
  $top=[int][Math]::Round([Math]::Floor($i/6)*$src.Height/4)
  $right=[int][Math]::Round((($i%6)+1)*$src.Width/6)
  $bottom=[int][Math]::Round(([Math]::Floor($i/6)+1)*$src.Height/4)
  $tile=[System.Drawing.Bitmap]::new(32,32)
  $g=[System.Drawing.Graphics]::FromImage($tile)
  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
  $g.DrawImage($src,[System.Drawing.Rectangle]::new(0,0,32,32),$left,$top,($right-$left),($bottom-$top),[System.Drawing.GraphicsUnit]::Pixel)
  $tile.Save((Join-Path $dest ($names[$i]+'.png')))
  $pg.DrawImageUnscaled($tile,($i%6)*32,[int][Math]::Floor($i/6)*32)
  $g.Dispose();$tile.Dispose()
 }
 $packed.Save((Join-Path $dest 'atlas-32.png'))
} finally { $src.Dispose();$pg.Dispose();$packed.Dispose() }
[ordered]@{tileSize=32;columns=6;rows=4;tiles=$names} | ConvertTo-Json | Set-Content (Join-Path $dest 'tileset.json')
# Preview all four roof/facade combinations, assembled exclusively from tiles.
$preview=[System.Drawing.Bitmap]::new(416,144)
$g=[System.Drawing.Graphics]::FromImage($preview)
$g.Clear([System.Drawing.Color]::FromArgb(115,205,167))
for($variant=0;$variant -lt 4;$variant++) {
 $roof=[int][Math]::Floor($variant/2)*3
 $wall=($variant%2)*3
 for($r=0;$r -lt 4;$r++){for($c=0;$c -lt 3;$c++){
  $offset=if($r -lt 2){$roof}else{$wall}
  $tile=[System.Drawing.Bitmap]::new((Join-Path $dest ($names[$r*6+$offset+$c]+'.png')))
  $g.DrawImageUnscaled($tile,8+$variant*104+$c*32,8+$r*32)
  $tile.Dispose()
 }}
}
$preview.Save((Join-Path $dest 'assembly-preview.png'))
$g.Dispose();$preview.Dispose()
