# Builds the Edge Add-ons and Opera add-ons images from icons/ and store/chrome/:
#   store/edge/logo-300x300.png          (Edge: required store logo)
#   store/edge/promo-tile-440x280.png    (Edge: optional, same as Chrome)
#   store/edge/screenshot-N.png          (Edge: 1280x800, same as Chrome)
#   store/opera/icon-64x64.png           (Opera: required)
#   store/opera/screenshot-N.png         (Opera: 612x408)
# Run from the project folder after tools/make-store-images.ps1:
#   powershell -File tools/make-edge-opera-images.ps1
param([string]$Root = (Get-Location).Path)
Add-Type -AssemblyName System.Drawing

$chrome = Join-Path $Root "store\chrome"
$edge = Join-Path $Root "store\edge"
$opera = Join-Path $Root "store\opera"
New-Item -ItemType Directory -Force $edge, $opera | Out-Null

# Icons drawn at the exact sizes (sharper than scaling the 128 px icon up).
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) "ltr-icons"
& (Join-Path $Root "tools\make-icons.ps1") -OutDir $tmp -Sizes 300, 64
Copy-Item (Join-Path $tmp "icon-300.png") (Join-Path $edge "logo-300x300.png") -Force
Copy-Item (Join-Path $tmp "icon-64.png") (Join-Path $opera "icon-64x64.png") -Force

Copy-Item (Join-Path $chrome "promo-tile-440x280.png") $edge -Force
Get-ChildItem $chrome -Filter "screenshot-*.png" | ForEach-Object {
  Copy-Item $_.FullName $edge -Force

  # Opera: 612x408, the screenshot scaled to fill it; the wide side margins are cropped a little.
  $src = [System.Drawing.Image]::FromFile($_.FullName)
  $W = 612; $H = 408
  $bmp = New-Object System.Drawing.Bitmap $W, $H, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.Clear($src.GetPixel(2, 2))
  $scale = [Math]::Max($W / $src.Width, $H / $src.Height)
  $w = [int]($src.Width * $scale); $h = [int]($src.Height * $scale)
  $g.DrawImage($src, [int](($W - $w) / 2), [int](($H - $h) / 2), $w, $h)
  $g.Dispose(); $src.Dispose()
  $bmp.Save((Join-Path $opera $_.Name), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}
Get-ChildItem $edge, $opera | ForEach-Object { "$($_.Directory.Name)/$($_.Name)" }
