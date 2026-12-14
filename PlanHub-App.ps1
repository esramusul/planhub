$ErrorActionPreference = 'SilentlyContinue'
$appDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $appDir

# 1. Sunucuyu gizli baslat (eger 3001 zaten acik degilse)
$startedServer = $null
$portOpen = Test-NetConnection -ComputerName 127.0.0.1 -Port 3001 -InformationLevel Quiet
if (-not $portOpen) {
  $startedServer = Start-Process -FilePath "node" -ArgumentList "server/index.js" -WorkingDirectory $appDir -WindowStyle Hidden -PassThru
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 200
    if (Test-NetConnection -ComputerName 127.0.0.1 -Port 3001 -InformationLevel Quiet) { break }
  }
}

# 2. Chrome veya Edge bul (normal uygulama penceresi icin --app modu)
$browserPaths = @(
  "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles (x86)\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$browser = $browserPaths | Where-Object { Test-Path $_ } | Select-Object -First 1

$profileDir = Join-Path $env:LOCALAPPDATA "PlanHub_AppProfile"

if ($browser) {
  # Kendi profiliyle acildigi icin carpiya (X) basilinca bu process hemen biter
  $proc = Start-Process -FilePath $browser -ArgumentList @(
    "--app=http://localhost:3001",
    "--user-data-dir=`"$profileDir`"",
    "--window-size=1280,820"
  ) -PassThru
  $proc.WaitForExit()
} else {
  Start-Process "http://localhost:3001"
  exit
}

# 3. Pencere kapandiginda sunucuyu da otomatik kapat
if ($startedServer -and -not $startedServer.HasExited) {
  Stop-Process -Id $startedServer.Id -Force
}
