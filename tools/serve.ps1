# 在局域网内提供“电学实验室”，供手机和平板的浏览器打开。只提供这一个页面，只接受内网设备访问
param([int]$Port = 8790, [switch]$NoOpen)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$file = Join-Path $root '电学实验室.html'
if (-not (Test-Path -LiteralPath $file)) { Write-Host "找不到 $file，请把整个文件夹完整解压后再运行。"; exit 1 }

function Test-Lan([string]$ip) { return $ip -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|127\.)' }
$ips = @()
try { $ips = @(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | ForEach-Object { $_.IPv4Address.IPAddress }) } catch { }
if (-not $ips) { $ips = @([Net.Dns]::GetHostAddresses([Net.Dns]::GetHostName()) | Where-Object { $_.AddressFamily -eq 'InterNetwork' } | ForEach-Object { $_.ToString() }) }
$ips = @($ips | Where-Object { (Test-Lan $_) -and $_ -notmatch '^(127|169)\.' } | Select-Object -Unique)

$listeners = @()
for ($try = 0; $try -lt 20 -and -not $listeners; $try++) {
  $got = @()
  try { foreach ($ip in @('127.0.0.1') + $ips) { $l = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Parse($ip)), $Port; $l.ExclusiveAddressUse = $true; $l.Start(); $got += $l }; $listeners = $got }
  catch { $got | ForEach-Object { $_.Stop() }; $Port++ }
}
if (-not $listeners) { Write-Host '没有可用的端口，无法启动。'; exit 1 }

function Compress-Bytes([byte[]]$b) { $m = New-Object IO.MemoryStream; $g = New-Object IO.Compression.GZipStream $m, ([IO.Compression.CompressionMode]::Compress); $g.Write($b, 0, $b.Length); $g.Close(); return , $m.ToArray() }
$urls = @($ips | ForEach-Object { "http://${_}:$Port/" })
$page = [IO.File]::ReadAllBytes($file); $pageGz = Compress-Bytes $page
$list = '[' + (($urls | ForEach-Object { "'$_'" }) -join ',') + ']'
$conn = [Text.Encoding]::UTF8.GetBytes([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'connect.html'), [Text.Encoding]::UTF8).Replace('/*URLS*/[]/*END*/', $list))
$none = [Text.Encoding]::UTF8.GetBytes('没有这个页面')

Write-Host ''
Write-Host '  电学实验室：用手机或平板打开' -ForegroundColor Cyan
if ($urls) { Write-Host '  手机和电脑连同一个 Wi-Fi，在手机浏览器里输入：'; $urls | ForEach-Object { Write-Host "    $_" -ForegroundColor Yellow } } else { Write-Host '  没有找到局域网地址，请先连上 Wi-Fi 或网线再重新运行。' }
Write-Host "  扫码页面：http://127.0.0.1:$Port/connect"
Write-Host '  用完关掉这个窗口就停止共享。'
Write-Host ''
if (-not $NoOpen) { Start-Process "http://127.0.0.1:$Port/connect" }

# 手机浏览器会预先建立不发数据的空连接，所以逐个轮询，不能停在某一个连接上等
$open = New-Object Collections.ArrayList
try {
  while ($true) {
    foreach ($l in $listeners) { while ($l.Pending()) { $c = $l.AcceptTcpClient(); $c.SendTimeout = 15000; $c.ReceiveTimeout = 2000; [void]$open.Add(@{ c = $c; t = [DateTime]::UtcNow; s = '' }) } }
    foreach ($o in @($open)) {
      $c = $o.c; $end = $false
      try {
        $from = $c.Client.RemoteEndPoint.Address.ToString()
        if (-not (Test-Lan $from)) { $end = $true }
        elseif ($c.Available -gt 0) {
          $buf = New-Object byte[] 8192; $st = $c.GetStream(); $n = $st.Read($buf, 0, $buf.Length); $o.s += [Text.Encoding]::ASCII.GetString($buf, 0, $n)
          if ($o.s.Contains("`r`n`r`n") -or $o.s.Length -gt 32768) {
            $end = $true; $line = ($o.s -split "`r`n")[0] -split ' '; $path = ($line[1] -split '\?')[0]; $code = '200 OK'; $body = $none; $enc = ''
            if ($line[0] -notin 'GET', 'HEAD') { $code = '405 Method Not Allowed' }
            elseif ($path -eq '/' -or $path -eq '/index.html') { if ($o.s -match '(?im)^accept-encoding:.*\bgzip\b') { $body = $pageGz; $enc = "Content-Encoding: gzip`r`n" } else { $body = $page }; if ($line[0] -eq 'GET') { Write-Host "  $(Get-Date -Format HH:mm:ss)  $from 打开了页面" } }
            elseif ($path -eq '/connect' -and $from -eq '127.0.0.1') { $body = $conn }
            else { $code = '404 Not Found' }
            $h = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $code`r`nContent-Type: text/html; charset=utf-8`r`nContent-Length: $($body.Length)`r`n${enc}Cache-Control: no-cache`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n`r`n")
            $st.Write($h, 0, $h.Length); if ($line[0] -ne 'HEAD') { $st.Write($body, 0, $body.Length) }; $st.Flush(); $c.Client.Shutdown([Net.Sockets.SocketShutdown]::Send)
          }
        }
        elseif (([DateTime]::UtcNow - $o.t).TotalSeconds -gt 20) { $end = $true }
      } catch { $end = $true }
      if ($end) { $c.Close(); $open.Remove($o) }
    }
    Start-Sleep -Milliseconds 15
  }
} finally { $listeners | ForEach-Object { $_.Stop() } }
