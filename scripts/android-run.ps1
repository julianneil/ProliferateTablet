. "$PSScriptRoot\android-common.ps1"
Invoke-TabletAdb shell am start -W -n "$Package/.MainActivity"
