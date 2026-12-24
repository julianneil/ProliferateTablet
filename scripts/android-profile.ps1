param([switch]$IdleSample)
. "$PSScriptRoot\android-common.ps1"
$dir = Join-Path $Repo ("reports\tablet-" + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -ItemType Directory -Path $dir | Out-Null
$appPid = (Invoke-TabletAdb shell pidof -s $Package).Trim()
if ($appPid -notmatch '^\d+$') { throw 'Launch the app first.' }
Invoke-TabletAdb shell dumpsys meminfo $appPid > "$dir\app.txt"
Invoke-TabletAdb shell dumpsys gfxinfo $Package > "$dir\frames.txt"
Invoke-TabletAdb shell dumpsys battery > "$dir\battery.txt"
Invoke-TabletAdb shell dumpsys thermalservice > "$dir\thermal.txt"
Invoke-TabletAdb shell run-as $Package du -sk . > "$dir\private-kib.txt"
Invoke-TabletAdb shell dumpsys cpuinfo | Select-String 'app.proliferate|sandboxed_process|TOTAL' > "$dir\cpu.txt"
# Only associate renderer processes that ActivityManager explicitly ties to this package.
$services = Invoke-TabletAdb shell dumpsys activity services $Package
$services | Select-String 'sandboxed_process' > "$dir\bindings.txt"
$renderers = foreach ($line in $services) {
    if ($line -match 'app=ProcessRecord\{\S+\s+(\d+):[^ ]*sandboxed_process') { $Matches[1] }
}
foreach ($renderer in ($renderers | Sort-Object -Unique)) {
    Invoke-TabletAdb shell dumpsys meminfo $renderer > "$dir\renderer-$renderer.txt"
}
Invoke-TabletAdb logcat -d -v threadtime "--pid=$appPid" > "$dir\log.txt"
if ($IdleSample) {
    $processes = (@($appPid) + @($renderers | Sort-Object -Unique)) -join ','
    Invoke-TabletAdb shell dumpsys gfxinfo $Package > "$dir\before.txt"
    Invoke-TabletAdb shell top -b -d 1 -n 11 -p $processes > "$dir\top.txt"
    Invoke-TabletAdb shell dumpsys gfxinfo $Package > "$dir\after.txt"
}
Write-Output $dir
