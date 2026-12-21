Add-Type -AssemblyName System.Drawing
$root=$PSScriptRoot
$dir=Join-Path $root 'courtyard'
$names=@('shrubs','hedge','flower-bed','tree','market-cart','entrance-steps')
$src=[System.Drawing.Bitmap]::new((Join-Path $dir 'source-atlas.png'))
$atlas=[System.Drawing.Bitmap]::new(192,128)
$ag=[System.Drawing.Graphics]::FromImage($atlas)
for($i=0;$i -lt 6;$i++){
 $x=[int][Math]::Round(($i%3)*$src.Width/3);$y=[int][Math]::Round([Math]::Floor($i/3)*$src.Height/2)
 $right=[int][Math]::Round((($i%3)+1)*$src.Width/3);$bottom=[int][Math]::Round(([Math]::Floor($i/3)+1)*$src.Height/2)
 $b=[System.Drawing.Bitmap]::new(64,64);$bg=[System.Drawing.Graphics]::FromImage($b)
 $bg.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$bg.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
 $bg.DrawImage($src,[System.Drawing.Rectangle]::new(0,0,64,64),$x,$y,($right-$x),($bottom-$y),[System.Drawing.GraphicsUnit]::Pixel)
 $b.Save((Join-Path $dir ($names[$i]+'.png')));$ag.DrawImageUnscaled($b,($i%3)*64,[int][Math]::Floor($i/3)*64)
 $bg.Dispose();$b.Dispose()
}
$atlas.Save((Join-Path $dir 'atlas.png'));$ag.Dispose();$atlas.Dispose();$src.Dispose()
[ordered]@{cellSize=64;columns=3;rows=2;names=$names} | ConvertTo-Json | Set-Content (Join-Path $dir 'manifest.json')

$preview=[System.Drawing.Bitmap]::new(512,448)
$g=[System.Drawing.Graphics]::FromImage($preview)
$grass=[System.Drawing.Bitmap]::new((Join-Path (Split-Path $root -Parent) 'grass-meadow.png'))
for($y=0;$y -lt 448;$y+=32){for($x=0;$x -lt 512;$x+=32){$g.DrawImageUnscaled($grass,$x,$y)}}
$grass.Dispose()
function Stamp([string]$file,[int]$x,[int]$y){$b=[System.Drawing.Bitmap]::new((Join-Path $root $file));$g.DrawImageUnscaled($b,$x,$y);$b.Dispose()}
$ground=@{}
for($r=6;$r -le 11;$r++){for($c=3;$c -le 12;$c++){
 if(($r -eq 6 -or $r -eq 11) -and ($c -eq 3 -or $c -eq 12)){continue}
 $ground["$c,$r"]=$true
}}
# Connections to the neighboring streets, without curbs across entrances.
for($c=0;$c -lt 16;$c++){foreach($r in @(8,9)){$ground["$c,$r"]=$true}}
for($r=5;$r -lt 14;$r++){foreach($c in @(7,8)){$ground["$c,$r"]=$true}}
foreach($key in $ground.Keys){
 $c,$r=$key.Split(',') | ForEach-Object {[int]$_}
 $n=$ground.ContainsKey("$c,$($r-1)");$s=$ground.ContainsKey("$c,$($r+1)");$w=$ground.ContainsKey("$($c-1),$r");$e=$ground.ContainsKey("$($c+1),$r")
 $name=if(!$n -and !$w){'border-nw'}elseif(!$n -and !$e){'border-ne'}elseif(!$s -and !$w){'border-sw'}elseif(!$s -and !$e){'border-se'}elseif(!$n){'border-n'}elseif(!$s){'border-s'}elseif(!$w){'border-w'}elseif(!$e){'border-e'}else{@('cobble-a','cobble-b','cobble-worn')[($c*3+$r)%3]}
 Stamp ('paving/'+$name+'.png') ($c*32) ($r*32)
}
$placements=@(
 @{asset='courtyard/entrance-steps.png';x=224;y=144},
 @{asset='town-hall/atlas.png';x=192;y=32},
 @{asset='courtyard/tree.png';x=64;y=112},
 @{asset='courtyard/tree.png';x=384;y=80},
 @{asset='courtyard/hedge.png';x=128;y=120},
 @{asset='courtyard/hedge.png';x=320;y=120},
 @{asset='props/noticeboard.png';x=112;y=152},
 @{asset='courtyard/market-cart.png';x=336;y=176},
 @{asset='courtyard/shrubs.png';x=48;y=192},
 @{asset='courtyard/shrubs.png';x=416;y=192},
 @{asset='props/lamp.png';x=64;y=208},
 @{asset='props/lamp.png';x=400;y=208},
 @{asset='props/fountain.png';x=144;y=224},
 @{asset='props/bench.png';x=112;y=304},
 @{asset='props/bench.png';x=320;y=304},
 @{asset='courtyard/flower-bed.png';x=112;y=344},
 @{asset='props/planter.png';x=320;y=344},
 @{asset='courtyard/hedge.png';x=48;y=376},
 @{asset='courtyard/shrubs.png';x=400;y=368}
)
foreach($p in $placements){Stamp $p.asset $p.x $p.y}
$preview.Save((Join-Path $root 'courtyard-preview-native.png'))
$g.Dispose()
$large=[System.Drawing.Bitmap]::new(1024,896);$lg=[System.Drawing.Graphics]::FromImage($large)
$lg.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor;$lg.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
$lg.DrawImage($preview,0,0,1024,896)
$large.Save((Join-Path $root 'courtyard-preview.png'))
$lg.Dispose();$large.Dispose();$preview.Dispose()
[ordered]@{previewOnly=$true;width=512;height=448;tileSize=32;pavedCells=@($ground.Keys | Sort-Object);objects=$placements} | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $dir 'example-layout.json')
