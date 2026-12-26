param(
    [int]$Port = 5880,
    [switch]$NoBrowser
)

$RootDir = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($RootDir)) {
    $RootDir = (Get-Location).Path
}
$RootDir = [System.IO.Path]::GetFullPath($RootDir)

$MimeTypes = @{
    ".html"  = "text/html; charset=utf-8"
    ".htm"   = "text/html; charset=utf-8"
    ".js"    = "application/javascript; charset=utf-8"
    ".mjs"   = "application/javascript; charset=utf-8"
    ".css"   = "text/css; charset=utf-8"
    ".json"  = "application/json; charset=utf-8"
    ".svg"   = "image/svg+xml"
    ".png"   = "image/png"
    ".jpg"   = "image/jpeg"
    ".jpeg"  = "image/jpeg"
    ".webp"  = "image/webp"
    ".ico"   = "image/x-icon"
    ".woff2" = "font/woff2"
    ".woff"  = "font/woff"
    ".txt"   = "text/plain; charset=utf-8"
    ".md"    = "text/markdown; charset=utf-8"
}

$ListenerV4 = $null
$ListenerV6 = $null
$ActivePort = $Port

# Try requested port first, then automatically fall back across +1..+9 if busy
for ($p = $Port; $p -le ($Port + 9); $p++) {
    $v4 = $null
    $v6 = $null
    try {
        $v4 = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
        $v4.Start()
    } catch {
        if ($v4) { try { $v4.Stop() } catch {} }
        continue
    }

    # Also bind IPv6 loopback [::1] so Windows browsers resolving localhost -> ::1 connect instantly
    try {
        $v6 = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::IPv6Loopback, $p)
        $v6.Start()
    } catch {
        if ($v6) { try { $v6.Stop() } catch {} }
        $v6 = $null
    }

    $ListenerV4 = $v4
    $ListenerV6 = $v6
    $ActivePort = $p
    break
}

if ($null -eq $ListenerV4) {
    Write-Error "Failed to start HTTP server on ports $Port..$($Port + 9)."
    exit 1
}

$UrlV4 = "http://127.0.0.1:$ActivePort/"
$UrlLocal = "http://localhost:$ActivePort/"

Write-Host "=================================================================" -ForegroundColor DarkCyan
Write-Host "  Dual Memory Test Handler 3D Operating Simulator" -ForegroundColor Cyan
Write-Host "  Advantest M6242P  |  SEMES STH-5800  |  Side-by-Side Compare" -ForegroundColor White
Write-Host "  URL (IPv4) : $UrlV4" -ForegroundColor Green
Write-Host "  URL (Host) : $UrlLocal $(if ($ListenerV6) { '(IPv4 + IPv6 [::1])' } else { '(IPv4 only)' })" -ForegroundColor Green
if ($ActivePort -ne $Port) {
    Write-Host "  Note       : Port $Port was busy; switched automatically to $ActivePort" -ForegroundColor Yellow
}
Write-Host "  Root       : $RootDir" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "=================================================================" -ForegroundColor DarkCyan

if (-not $NoBrowser) {
    Start-Process $UrlV4
}

function Send-HttpResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$ContentType,
        [byte[]]$BodyBytes,
        [bool]$HeadOnly = $false
    )
    $headerText = "HTTP/1.1 $StatusCode $StatusText`r`n" +
                  "Content-Type: $ContentType`r`n" +
                  "Content-Length: $($BodyBytes.Length)`r`n" +
                  "Cache-Control: no-cache`r`n" +
                  "Connection: close`r`n`r`n"
    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if (-not $HeadOnly -and $BodyBytes.Length -gt 0) {
        $Stream.Write($BodyBytes, 0, $BodyBytes.Length)
    }
    $Stream.Flush()
}

function Handle-HttpRequest {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [string]$HeaderText
    )
    $firstLineEnd = $HeaderText.IndexOf("`r`n")
    $requestLine = if ($firstLineEnd -ge 0) { $HeaderText.Substring(0, $firstLineEnd) } else { $HeaderText.Trim() }
    if ([string]::IsNullOrWhiteSpace($requestLine)) { return }

    $parts = $requestLine.Split(' ')
    $method = if ($parts.Length -ge 1) { $parts[0].ToUpperInvariant() } else { "GET" }
    $target = if ($parts.Length -ge 2) { $parts[1] } else { "/" }

    $queryIdx = $target.IndexOf('?')
    if ($queryIdx -ge 0) { $target = $target.Substring(0, $queryIdx) }
    $rawPath = [System.Uri]::UnescapeDataString($target)
    if ($rawPath -eq "/" -or [string]::IsNullOrWhiteSpace($rawPath)) {
        $rawPath = "/index.html"
    }

    $relativePath = $rawPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
    $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $relativePath))

    if (-not $fullPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase)) {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("403 Forbidden")
        Send-HttpResponse -Stream $Stream -StatusCode 403 -StatusText "Forbidden" -ContentType "text/plain; charset=utf-8" -BodyBytes $bytes -HeadOnly ($method -eq "HEAD")
    } elseif (Test-Path -Path $fullPath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $contentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        Send-HttpResponse -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType $contentType -BodyBytes $bytes -HeadOnly ($method -eq "HEAD")
    } else {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $rawPath")
        Send-HttpResponse -Stream $Stream -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain; charset=utf-8" -BodyBytes $bytes -HeadOnly ($method -eq "HEAD")
    }
}

# Non-blocking multiplexed client queue so Chrome preconnects & parallel ES module fetches never stall
$ActiveClients = New-Object System.Collections.ArrayList
$ReadBuf = New-Object byte[] 4096
$IdleTimeoutMs = 1500

try {
    while ($true) {
        $didWork = $false

        # Accept all pending IPv4 & IPv6 connections immediately without blocking
        foreach ($listener in @($ListenerV4, $ListenerV6)) {
            if ($null -eq $listener) { continue }
            while ($listener.Pending()) {
                try {
                    $tcp = $listener.AcceptTcpClient()
                    $tcp.NoDelay = $true
                    $tcp.SendTimeout = 5000
                    $tcp.ReceiveTimeout = 250
                    $null = $ActiveClients.Add([PSCustomObject]@{
                        Client    = $tcp
                        Stream    = $tcp.GetStream()
                        Buffer    = New-Object System.Text.StringBuilder
                        CreatedAt = [System.Diagnostics.Stopwatch]::StartNew()
                    })
                    $didWork = $true
                } catch {}
            }
        }

        # Process all ready sockets non-blockingly
        for ($i = $ActiveClients.Count - 1; $i -ge 0; $i--) {
            $item = $ActiveClients[$i]
            $closeNow = $false
            try {
                $client = $item.Client
                $stream = $item.Stream

                if (-not $client.Connected) {
                    $closeNow = $true
                } elseif ($client.Available -gt 0) {
                    $toRead = [Math]::Min($client.Available, $ReadBuf.Length)
                    $read = $stream.Read($ReadBuf, 0, $toRead)
                    if ($read -le 0) {
                        $closeNow = $true
                    } else {
                        $null = $item.Buffer.Append([System.Text.Encoding]::ASCII.GetString($ReadBuf, 0, $read))
                        $didWork = $true
                        $headerStr = $item.Buffer.ToString()
                        if ($headerStr.Contains("`r`n`r`n") -or $headerStr.Length -gt 16384) {
                            Handle-HttpRequest -Stream $stream -HeaderText $headerStr
                            $closeNow = $true
                        }
                    }
                } elseif ($client.Client.Poll(0, [System.Net.Sockets.SelectMode]::SelectRead) -and $client.Available -eq 0) {
                    # Remote peer closed connection cleanly
                    $closeNow = $true
                } elseif ($item.CreatedAt.ElapsedMilliseconds -gt $IdleTimeoutMs) {
                    # Speculative preconnect or stale idle socket: close without stalling real requests
                    $closeNow = $true
                }
            } catch {
                $closeNow = $true
            }

            if ($closeNow) {
                try { $item.Client.Close() } catch {}
                $ActiveClients.RemoveAt($i)
            }
        }

        if (-not $didWork) {
            Start-Sleep -Milliseconds 5
        }
    }
} finally {
    foreach ($item in $ActiveClients) {
        try { $item.Client.Close() } catch {}
    }
    if ($ListenerV4) { try { $ListenerV4.Stop() } catch {} }
    if ($ListenerV6) { try { $ListenerV6.Stop() } catch {} }
}
