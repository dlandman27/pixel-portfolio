Add-Type -AssemblyName System.Drawing
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$names=@('straight-ew','straight-ns','corner-se','corner-sw','corner-ne','corner-nw','end-e','end-w','end-s','end-n','post','gate-ew')
$connections=@('EW','NS','SE','SW','NE','NW','E','W','S','N','','EW')
$source=[System.Drawing.Bitmap]::new((Join-Path $root 'source-atlas.png'))
$atlas=[System.Drawing.Bitmap]::new(128,96);$ag=[System.Drawing.Graphics]::FromImage($atlas)
$entries=@()
for($i=0;$i -lt 12;$i++){
 $col=$i%4;$row=[int][Math]::Floor($i/4)
 $x=[int][Math]::Round($col*$source.Width/4);$y=[int][Math]::Round($row*$source.Height/3)
 $right=[int][Math]::Round(($col+1)*$source.Width/4);$bottom=[int][Math]::Round(($row+1)*$source.Height/3)
 $tile=[System.Drawing.Bitmap]::new(32,32);$g=[System.Drawing.Graphics]::FromImage($tile)
 $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
 $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
 $g.DrawImage($source,[System.Drawing.Rectangle]::new(0,0,32,32),$x,$y,($right-$x),($bottom-$y),[System.Drawing.GraphicsUnit]::Pixel)
 $tile.Save((Join-Path $root ($names[$i]+'.png')));$ag.DrawImageUnscaled($tile,$col*32,$row*32)
 $g.Dispose();$tile.Dispose()
 $entries+=@{name=$names[$i];file=$names[$i]+'.png';column=$col;row=$row;connects=$connections[$i]}
}
$ag.Dispose();$atlas.Dispose();$source.Dispose()
$names+=@('cross-nesw','tee-new','tee-esw','tee-nes','tee-nsw')
$connections+=@('NESW','NEW','ESW','NES','NSW')
for($i=12;$i -lt $names.Count;$i++){
 $entries+=@{name=$names[$i];file=$names[$i]+'.png';column=$i%4;row=[int][Math]::Floor($i/4);connects=$connections[$i]}
}
# Assemble junction tiles from the SAME straight-run artwork so their edge
# pixels agree exactly. No rotation of upright pickets or alternate scale.
$horizontal=[System.Drawing.Bitmap]::new((Join-Path $root 'straight-ew.png'))
$vertical=[System.Drawing.Bitmap]::new((Join-Path $root 'straight-ns.png'))
$post=[System.Drawing.Bitmap]::new((Join-Path $root 'post.png'))
$minX=32;$minY=32;$maxX=0;$maxY=0
for($y=0;$y -lt 32;$y++){for($x=0;$x -lt 32;$x++){if($post.GetPixel($x,$y).A -gt 127){$minX=[Math]::Min($minX,$x);$minY=[Math]::Min($minY,$y);$maxX=[Math]::Max($maxX,$x);$maxY=[Math]::Max($maxY,$y)}}}
foreach($i in @((2..9)+(12..16))){
 $tile=[System.Drawing.Bitmap]::new(32,32);$g=[System.Drawing.Graphics]::FromImage($tile)
 $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
 foreach($direction in $connections[$i].ToCharArray()){
  $rect=switch($direction){'N'{[System.Drawing.Rectangle]::new(0,0,32,16)} 'S'{[System.Drawing.Rectangle]::new(0,16,32,16)} 'E'{[System.Drawing.Rectangle]::new(16,0,16,32)} 'W'{[System.Drawing.Rectangle]::new(0,0,16,32)}}
  $part=if($direction -eq 'N' -or $direction -eq 'S'){$vertical}else{$horizontal}
  $g.DrawImage($part,$rect,$rect.X,$rect.Y,$rect.Width,$rect.Height,[System.Drawing.GraphicsUnit]::Pixel)
 }
 $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
 $g.DrawImage($post,[System.Drawing.Rectangle]::new(12,6,8,20),$minX,$minY,($maxX-$minX+1),($maxY-$minY+1),[System.Drawing.GraphicsUnit]::Pixel)
 $g.Dispose()
 # Preserve connector pixels byte-for-byte, including partially transparent edges.
 foreach($direction in $connections[$i].ToCharArray()){for($k=0;$k -lt 32;$k++){
  switch($direction){'N'{$tile.SetPixel($k,0,$vertical.GetPixel($k,0))} 'S'{$tile.SetPixel($k,31,$vertical.GetPixel($k,31))} 'E'{$tile.SetPixel(31,$k,$horizontal.GetPixel(31,$k))} 'W'{$tile.SetPixel(0,$k,$horizontal.GetPixel(0,$k))}}
 }}
 $tile.Save((Join-Path $root ($names[$i]+'.png')));$tile.Dispose()
}
# Retain exact connection pixels at the gate edges too.
$gateSource=[System.Drawing.Bitmap]::new((Join-Path $root 'gate-ew.png'))
$gate=[System.Drawing.Bitmap]::new(32,32)
$copy=[System.Drawing.Graphics]::FromImage($gate)
$copy.DrawImageUnscaled($gateSource,0,0)
$copy.Dispose()
$gateSource.Dispose()
$gg=[System.Drawing.Graphics]::FromImage($gate)
$gg.CompositingMode=[System.Drawing.Drawing2D.CompositingMode]::SourceCopy
$gg.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$gg.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
foreach($x in @(0,28)){$gg.DrawImage($horizontal,[System.Drawing.Rectangle]::new($x,0,4,32),$x,0,4,32,[System.Drawing.GraphicsUnit]::Pixel)}
$gg.Dispose()
for($k=0;$k -lt 32;$k++){$gate.SetPixel(0,$k,$horizontal.GetPixel(0,$k));$gate.SetPixel(31,$k,$horizontal.GetPixel(31,$k))}
$gate.Save((Join-Path $root 'gate-ew.png'),[System.Drawing.Imaging.ImageFormat]::Png);$gate.Dispose()
$horizontal.Dispose();$vertical.Dispose();$post.Dispose()
$atlas=[System.Drawing.Bitmap]::new(128,160);$ag=[System.Drawing.Graphics]::FromImage($atlas)
for($i=0;$i -lt $names.Count;$i++){$tile=[System.Drawing.Bitmap]::new((Join-Path $root ($names[$i]+'.png')));$ag.DrawImageUnscaled($tile,($i%4)*32,[int][Math]::Floor($i/4)*32);$tile.Dispose()}
$atlas.Save((Join-Path $root 'atlas-32.png'));$ag.Dispose();$atlas.Dispose()
[ordered]@{tileSize=32;columns=4;rows=5;directions=@{N='up';E='right';S='down';W='left'};tiles=$entries} | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $root 'manifest.json')
# Demonstrate every corner and both straight orientations, plus a gate.
$preview=[System.Drawing.Bitmap]::new(384,288);$pg=[System.Drawing.Graphics]::FromImage($preview)
$grass=[System.Drawing.Bitmap]::new((Join-Path (Split-Path $root -Parent) 'grass-meadow.png'))
for($y=0;$y -lt 288;$y+=32){for($x=0;$x -lt 384;$x+=32){$pg.DrawImageUnscaled($grass,$x,$y)}};$grass.Dispose()
function Stamp([string]$name,[int]$col,[int]$row){$b=[System.Drawing.Bitmap]::new((Join-Path $root ($name+'.png')));$pg.DrawImageUnscaled($b,$col*32,$row*32);$b.Dispose()}
Stamp 'corner-se' 1 1;Stamp 'corner-sw' 8 1;Stamp 'corner-ne' 1 6;Stamp 'corner-nw' 8 6
for($c=2;$c -lt 8;$c++){Stamp 'straight-ew' $c 1;Stamp $(if($c -eq 3){'gate-ew'}else{'straight-ew'}) $c 6}
for($r=2;$r -lt 6;$r++){Stamp 'straight-ns' 1 $r;Stamp 'straight-ns' 8 $r}
Stamp 'end-s' 10 1;Stamp 'straight-ns' 10 2;Stamp 'end-n' 10 3
for($c=2;$c -lt 8;$c++){Stamp 'straight-ew' $c 4}
for($r=2;$r -lt 6;$r++){Stamp 'straight-ns' 5 $r}
Stamp 'cross-nesw' 5 4
Stamp 'tee-esw' 5 1;Stamp 'tee-new' 5 6
Stamp 'tee-nes' 1 4;Stamp 'tee-nsw' 8 4
Stamp 'post' 10 6
$preview.Save((Join-Path $root 'assembly-preview-native.png'));$pg.Dispose()
$large=[System.Drawing.Bitmap]::new(1152,864);$lg=[System.Drawing.Graphics]::FromImage($large)
$lg.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$lg.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
$lg.DrawImage($preview,0,0,1152,864);$large.Save((Join-Path $root 'assembly-preview.png'))
$lg.Dispose();$large.Dispose();$preview.Dispose()

