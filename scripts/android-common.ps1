$ErrorActionPreference = 'Stop'
$Repo = Split-Path $PSScriptRoot -Parent
$Package = 'app.proliferate'
$Apk = Join-Path $Repo 'android\app\build\outputs\apk\debug\app-debug.apk'
if (!$env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (!$env:JAVA_HOME -and (Test-Path "$Repo\tools\jdk-17\bin\javac.exe")) {
    $env:JAVA_HOME = "$Repo\tools\jdk-17"
}
if ($env:JAVA_HOME) { $env:Path = "$env:JAVA_HOME\bin;$env:Path" }

function Invoke-CheckedCommand {
    param([string]$Tool, [string[]]$Arguments)
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Tool failed with exit code $LASTEXITCODE" }
}

function Invoke-TabletAdb {
    $adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
    $devices = @(Invoke-CheckedCommand $adb @('devices') | ForEach-Object {
        if ($_ -match '^(\S+)\s+device\s*$') { $Matches[1] }
    })
    if ($env:ANDROID_SERIAL) { $devices = @($devices | Where-Object { $_ -ceq $env:ANDROID_SERIAL }) }
    if ($devices.Count -ne 1) { throw 'Connect one authorized tablet or set ANDROID_SERIAL.' }
    $target = @('-s', $devices[0])
    $model = Invoke-CheckedCommand $adb ($target + @('shell','getprop','ro.product.model'))
    if ("$model".Trim() -cne 'SM-X200') { throw "Expected SM-X200, found $model" }
    Invoke-CheckedCommand $adb ($target + $args)
}
