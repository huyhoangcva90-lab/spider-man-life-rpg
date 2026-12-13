[CmdletBinding(DefaultParameterSetName = 'Prompt')]
param(
    [Parameter(Mandatory, ParameterSetName = 'Prompt')]
    [string]$Prompt,

    [Parameter(Mandatory, ParameterSetName = 'TaskFile')]
    [string]$TaskFile,

    [ValidateSet('plan', 'accept-edits')]
    [string]$Mode = 'accept-edits',

    [ValidateSet('text', 'json', 'stream-json')]
    [string]$OutputFormat = 'stream-json',

    [string]$Model,

    [string]$PrintTimeout = '20m'
)

$ErrorActionPreference = 'Stop'

$agyPath = Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe'
if (-not (Test-Path -LiteralPath $agyPath)) {
    throw "Antigravity CLI not found at: $agyPath"
}

$workspacePath = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

if ($PSCmdlet.ParameterSetName -eq 'TaskFile') {
    $resolvedTaskFile = (Resolve-Path -LiteralPath $TaskFile).Path
    $Prompt = Get-Content -LiteralPath $resolvedTaskFile -Raw
}

Push-Location $workspacePath
try {
    # Let the signed-in account select its supported default model unless the
    # caller explicitly requests one. Old model identifiers may be retired.
    $agyArguments = @(
        '-p', $Prompt,
        '--add-dir', $workspacePath,
        '--mode', $Mode,
        '--sandbox',
        '--output-format', $OutputFormat,
        '--print-timeout', $PrintTimeout
    )
    if (-not [string]::IsNullOrWhiteSpace($Model)) {
        $agyArguments += @('--model', $Model)
    }
    & $agyPath @agyArguments

    if ($LASTEXITCODE -ne 0) {
        throw "Antigravity CLI exited with code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}
