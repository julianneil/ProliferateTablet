. "$PSScriptRoot\android-common.ps1"
if (!(Test-Path -LiteralPath $Apk)) { throw 'Run android-build.ps1 first.' }
# Package Manager checks signing compatibility. Never uninstall, downgrade or clear data.
Invoke-TabletAdb install -r $Apk
