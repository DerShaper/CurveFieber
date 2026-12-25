$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:4173/")
$listener.Start()

Write-Host "Curve Fever running at http://127.0.0.1:4173/"

while ($listener.IsListening) {
    $context = $listener.GetContext()
    $relative = $context.Request.Url.AbsolutePath.TrimStart("/")
    if ($relative.Length -eq 0) { $relative = "index.html" }
    $file = Join-Path $root $relative.Replace("/", "\")

    if (Test-Path $file -PathType Leaf) {
        $bytes = [System.IO.File]::ReadAllBytes($file)
        switch ([System.IO.Path]::GetExtension($file).ToLower()) {
            ".html" { $context.Response.ContentType = "text/html" }
            ".js" { $context.Response.ContentType = "text/javascript" }
            ".css" { $context.Response.ContentType = "text/css" }
        }
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
        $context.Response.StatusCode = 404
    }
    $context.Response.Close()
}
