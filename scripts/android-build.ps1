[CmdletBinding()]
param([switch]$Clean)
. "$PSScriptRoot\android-common.ps1"
Push-Location $Repo
try {
    foreach ($file in 'platforms\android-36\android.jar','build-tools\36.0.0\apksigner.bat') {
        if (!(Test-Path "$env:ANDROID_HOME\$file")) { throw "Missing Android SDK component $file" }
    }
    $pin = (Get-Content engine/FORGE_COMMIT -Raw).Trim()
    if (Test-Path engine/forge/.git) {
        $head = Invoke-CheckedCommand git @('-C','engine/forge','rev-parse','HEAD')
        if ($pin -ne $head) { throw "Forge needs $pin. Preserve changes and move the existing checkout aside before setup." }
    }
    Invoke-CheckedCommand java @('bridge/Launcher.java','setup')
    Invoke-CheckedCommand java @('bridge/Launcher.java','packed-check')
    foreach ($module in 'forge-core','forge-game','forge-ai','forge-gui','forge-gui-desktop') {
        $suffix = if ($module -eq 'forge-gui-desktop') { '-jar-with-dependencies' } else { '' }
        $jar = "engine/forge/$module/target/$module-2.0.17-SNAPSHOT$suffix.jar"
        if (!(Test-Path $jar -PathType Leaf)) { throw "Missing $jar" }
    }
    foreach ($dir in 'cardsfolder','tokenscripts') {
        if (!(Test-Path "engine/forge/forge-run/res/$dir/cardsfolder.zip")) { throw "Missing packed $dir" }
    }
    Set-Location android
    if ($Clean) { Invoke-CheckedCommand .\gradlew.bat @('clean') }
    $timer = [Diagnostics.Stopwatch]::StartNew()
    Invoke-CheckedCommand .\gradlew.bat @('assembleDebug','--stacktrace')
    $timer.Stop()
    Invoke-CheckedCommand "$env:ANDROID_HOME\build-tools\36.0.0\apksigner.bat" @('verify',$Apk)
    Write-Output "APK $Apk"
    Write-Output "$((Get-Item $Apk).Length) bytes in $($timer.Elapsed.TotalSeconds) Gradle seconds"
} finally {
    Pop-Location
}
