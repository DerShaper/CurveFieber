# Removes the black screenshot background from raw power-up textures, crops to
# content, pads/scales the cutout to a square and saves it as <name>_a.png.
# Run:  powershell -ExecutionPolicy Bypass -File .\prepare_alpha.ps1
Add-Type -AssemblyName System.Drawing

$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cropPad = 2          # extra pixels around the content bounding box
$size    = 128        # output square size (power-ups render tiny on the board)

Get-ChildItem $dir -Filter *.png | Where-Object { $_.BaseName -notlike '*_a' } | ForEach-Object {
  $src = [System.Drawing.Bitmap]::new($_.FullName)
  $rect = New-Object System.Drawing.Rectangle(0, 0, $src.Width, $src.Height)

  # 1) Make black-ish pixels transparent and find the content bounding box.
  $minX = $src.Width; $minY = $src.Height; $maxX = -1; $maxY = -1
  for ($y = 0; $y -lt $src.Height; $y++) {
    for ($x = 0; $x -lt $src.Width; $x++) {
      $p = $src.GetPixel($x, $y)
      if (($p.R -le 24) -and ($p.G -le 24) -and ($p.B -le 24)) {
        $src.SetPixel($x, $y, [System.Drawing.Color]::Transparent)
      } else {
        # Soften anti-aliased edges: darker pixels get partial transparency.
        $lum = [Math]::Max($p.R, [Math]::Max($p.G, $p.B))
        if ($lum -lt 70) {
          $alpha = [int](255 * ($lum - 24) / 46)
          $src.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $p.R, $p.G, $p.B))
        }
        if ($x -lt $minX) { $minX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }

  if ($maxX -lt 0) { Write-Warning "$($_.Name): no content found, skipped"; $src.Dispose(); continue }

  # 2) Crop (with padding), clamped to the bitmap bounds.
  $minX = [Math]::Max(0, $minX - $cropPad); $minY = [Math]::Max(0, $minY - $cropPad)
  $maxX = [Math]::Min($src.Width  - 1, $maxX + $cropPad)
  $maxY = [Math]::Min($src.Height - 1, $maxY + $cropPad)
  $cutRect = New-Object System.Drawing.Rectangle($minX, $minY, ($maxX - $minX + 1), ($maxY - $minY + 1))

  # 3) Scale square (stretch; icons are roughly square anyway) with smooth filtering.
  $out = [System.Drawing.Bitmap]::new($size, $size)
  $g = [System.Drawing.Graphics]::FromImage($out)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $destRect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
  $g.DrawImage($src, $destRect, $cutRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()

  $outPath = Join-Path $dir ($_.BaseName + '_a.png')
  $out.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Host "$($_.Name) -> $(if ($cutRect.Width -ne $cutRect.Height) { 'resized from ' } else { '' })$($cutRect.Width)x$($cutRect.Height) -> ${size}x${size}"

  $out.Dispose(); $src.Dispose()
}