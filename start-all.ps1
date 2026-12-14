# Starts all 3 TwinLite services locally in one place:
# 1) Classical 3D Backend (:3001)
# 2) Python QAOA JSON API (:8000)
# 3) Unified React/Three.js Frontend (:5173)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$procs = @()

try {
  $procs += Start-Process -FilePath "node" -ArgumentList "server.mjs" -WorkingDirectory (Join-Path $root "backend") -PassThru -NoNewWindow
  $procs += Start-Process -FilePath "python" -ArgumentList "api/server.py" -WorkingDirectory $root -PassThru -NoNewWindow
  $procs += Start-Process -FilePath "npm" -ArgumentList "run","dev" -WorkingDirectory (Join-Path $root "frontend") -PassThru -NoNewWindow

  Write-Host "TwinLite running in 1 place:"
  Write-Host "  Unified Frontend: http://localhost:5173"
  Write-Host "  3D Asset Backend: http://localhost:3001"
  Write-Host "  QAOA Python API:  http://127.0.0.1:8000"
  Write-Host "Press Ctrl+C to stop all services."

  Wait-Process -Id ($procs | ForEach-Object { $_.Id })
} finally {
  foreach ($p in $procs) {
    if ($p -and !$p.HasExited) {
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
    }
  }
}
