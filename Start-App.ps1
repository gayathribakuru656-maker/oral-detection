$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$node = (Get-Command node -ErrorAction Stop).Source
$portNumber = if ($env:PORT) { $env:PORT } else { '3000' }
$appPorts = @($portNumber, '3001') | Select-Object -Unique
function Get-AppPort {
    foreach ($candidatePort in $appPorts) {
        try {
            $status = Invoke-RestMethod "http://localhost:$candidatePort/api/status" -TimeoutSec 2
            if ($status.system -eq 'Aarogya Drishti Tele-Oncology Server') {
                return $candidatePort
            }
        } catch { }
    }
    return $null
}

$activePort = Get-AppPort
if (-not $activePort) {
    $serverProcess = Start-Process -FilePath $node -ArgumentList 'server.js' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $activePort = Get-AppPort
        if ($activePort) { break }
        if ($serverProcess.HasExited) { break }
        Start-Sleep -Milliseconds 300
    }
}
if (-not $activePort) {
    $checkedPorts = $appPorts -join ', '
    throw "App server could not start. Checked localhost ports: $checkedPorts. Check whether those ports are in use."
}
Start-Process "http://localhost:$activePort"
