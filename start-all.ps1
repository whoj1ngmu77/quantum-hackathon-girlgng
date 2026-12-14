# Starts all 3 TwinLite services locally in one place, wakes Render, and opens the app:

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$procs = @()

try {
  try { Invoke-RestMethod -Uri "https://twinlite-backend.onrender.com/api/health" -TimeoutSec 5 | Out-Null } catch {}

  $procs += Start-Process -FilePath "node" -ArgumentList "server.mjs" -WorkingDirectory (Join-Path $root "backend") -PassThru -NoNewWindow
  $procs += Start-Process -FilePath "python" -ArgumentList "api/server.py" -WorkingDirectory $root -PassThru -NoNewWindow
  $procs += Start-Process -FilePath "npm" -ArgumentList "run","dev" -WorkingDirectory (Join-Path $root "frontend") -PassThru -NoNewWindow

  Start-Sleep -Seconds 2
  Start-Process "http://localhost:5173"

  Write-Host "TwinLite running in 1 place: http://localhost:5173 (Ctrl+C to stop)"
  Wait-Process -Id ($procs | ForEach-Object { $_.Id })
} finally {
  foreach ($p in $procs) {
    if ($p -and !$p.HasExited) {
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
  }
}
