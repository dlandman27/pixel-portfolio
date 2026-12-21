Add-Type -AssemblyName System.Drawing
$root=$PSScriptRoot
$sets=@(
 @{folder='paving';cols=4;rows=4;size=32;names=@('border-nw','border-n','border-ne','cobble-a','border-w','cobble-b','border-e','cobble-worn','border-sw','border-s','border-se','cobble-moss','corner-alt-nw','corner-alt-ne','corner-alt-sw','corner-alt-se')},
 @{folder='town-hall';cols=4;rows=4;size=32;names=@('roof-top-left','roof-ridge-left','roof-ridge-right','roof-top-right','roof-eave-left','roof-clock-left','roof-clock-right','roof-eave-right','wall-window-left','wall-center-left','wall-center-right','wall-window-right','foundation-left','door-left','door-right','foundation-right')},
 @{folder='props';cols=3;rows=2;size=64;names=@('fountain','bench','lamp','planter','noticeboard','flower-urn')}
)
foreach($set in $sets){
 $dir=Join-Path $root $set.folder
 $source=[System.Drawing.Bitmap]::new((Join-Path $dir 'source-atlas.png'))
 $packed=[System.Drawing.Bitmap]::new(($set.cols*$set.size),($set.rows*$set.size))
 $pg=[System.Drawing.Graphics]::FromImage($packed)
 try{
  for($i=0;$i -lt $set.names.Count;$i++){
   $col=$i%$set.cols;$row=[int][Math]::Floor($i/$set.cols)
   $x=[int][Math]::Round($col*$source.Width/$set.cols);$y=[int][Math]::Round($row*$source.Height/$set.rows)
   $right=[int][Math]::Round(($col+1)*$source.Width/$set.cols);$bottom=[int][Math]::Round(($row+1)*$source.Height/$set.rows)
   $tile=[System.Drawing.Bitmap]::new($set.size,$set.size);$g=[System.Drawing.Graphics]::FromImage($tile)
   $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
   $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
   $g.DrawImage($source,[System.Drawing.Rectangle]::new(0,0,$set.size,$set.size),$x,$y,($right-$x),($bottom-$y),[System.Drawing.GraphicsUnit]::Pixel)
   $tile.Save((Join-Path $dir ($set.names[$i]+'.png')))
   $pg.DrawImageUnscaled($tile,$col*$set.size,$row*$set.size)
   $g.Dispose();$tile.Dispose()
  }
  if($set.folder -eq 'paving'){
   # Reuse the continuous north border in the opposite orientation.
   $south=[System.Drawing.Bitmap]::new((Join-Path $dir 'border-n.png'))
   $south.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone)
   $south.Save((Join-Path $dir 'border-s.png'))
   $pg.DrawImageUnscaled($south,32,64);$south.Dispose()
  }
  $packed.Save((Join-Path $dir 'atlas.png'))
 }finally{$pg.Dispose();$packed.Dispose();$source.Dispose()}
 [ordered]@{cellSize=$set.size;columns=$set.cols;rows=$set.rows;names=$set.names} | ConvertTo-Json | Set-Content (Join-Path $dir 'manifest.json')
}
# Example layout for visual QA only; never read by the application.
$preview=[System.Drawing.Bitmap]::new(384,352)
$g=[System.Drawing.Graphics]::FromImage($preview)
$g.Clear([System.Drawing.Color]::FromArgb(115,205,167))
function Stamp([string]$file,[int]$x,[int]$y){$b=[System.Drawing.Bitmap]::new((Join-Path $root $file));$g.DrawImageUnscaled($b,$x,$y);$b.Dispose()}
for($r=0;$r -lt 6;$r++){for($c=0;$c -lt 10;$c++){
 $name=if($r -eq 0){if($c -eq 0){'border-nw'}elseif($c -eq 9){'border-ne'}else{'border-n'}}elseif($r -eq 5){if($c -eq 0){'border-sw'}elseif($c -eq 9){'border-se'}else{'border-s'}}elseif($c -eq 0){'border-w'}elseif($c -eq 9){'border-e'}else{@('cobble-a','cobble-b','cobble-worn')[($r+$c)%3]}
 Stamp ('paving/'+$name+'.png') (32+$c*32) (144+$r*32)
}}
Stamp 'town-hall/atlas.png' 128 16
Stamp 'props/fountain.png' 160 192
Stamp 'props/bench.png' 64 192
Stamp 'props/bench.png' 256 256
Stamp 'props/noticeboard.png' 64 96
Stamp 'props/lamp.png' 256 96
Stamp 'props/planter.png' 128 272
Stamp 'props/flower-urn.png' 256 160
$preview.Save((Join-Path $root 'assembly-preview.png'))
$g.Dispose();$preview.Dispose()
