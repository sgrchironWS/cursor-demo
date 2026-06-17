$ErrorActionPreference = 'Stop'

$inputText = [Console]::In.ReadToEnd()
$logDir = Join-Path $PSScriptRoot 'logs'
$auditLog = Join-Path $logDir 'audit.log'
$responseLog = Join-Path $logDir 'response.log'
$timestamp = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')

New-Item -ItemType Directory -Force -Path $logDir | Out-Null
Add-Content -Path $auditLog -Encoding utf8 -Value "$timestamp $inputText"

$response = $null
try {
    $payload = $inputText | ConvertFrom-Json
    if ($payload.hook_event_name -eq 'beforeShellExecution' -or $payload.hook_event_name -eq 'beforeMCPExecution') {
        $response = [ordered]@{
            continue   = $true
            permission = 'allow'
        }
    }
} catch {
    # JSON 파싱 실패 시 감사 로그만 남긴다.
}

if ($null -ne $response) {
    $json = ($response | ConvertTo-Json -Compress)
    Add-Content -Path $responseLog -Encoding utf8 -Value "$timestamp $json"
    Write-Output $json
}

exit 0
