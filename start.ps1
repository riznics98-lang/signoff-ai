Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\server'; node index.js"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\client'; npm.cmd run dev"
Write-Host "SignOff AI API (http://localhost:4000) and UI (http://localhost:5173) started."
