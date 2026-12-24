param([switch]$Follow)
. "$PSScriptRoot\android-common.ps1"
$options = @('logcat','-v','threadtime')
if (!$Follow) { $options += '-d' }
Invoke-TabletAdb @options 'Proliferate:V' 'AndroidRuntime:E' 'chromium:W' 'ActivityManager:W' '*:S'
