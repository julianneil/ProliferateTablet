# Windows Android build and tablet workflow

Use the repository root in PowerShell. Install Git for Windows and a 64-bit Temurin JDK 17. Point JAVA_HOME at the JDK, or unpack it into the ignored tools/jdk-17 directory. Use a short local path with room for Forge, Maven and Gradle. Keep OneDrive files available offline if using a synced folder.

Install the Android SDK command-line tools from Google. If the SDK is elsewhere, change ANDROID_HOME for this terminal. Review any license prompts interactively.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
. .\scripts\android-common.ps1
$env:Path = "$env:ANDROID_HOME\platform-tools;$env:Path"
java -version
javac -version
git --version
& "$env:ANDROID_HOME\cmdline-tools\latest\bin\sdkmanager.bat" "platform-tools" "platforms;android-36" "build-tools;36.0.0"
.\scripts\android-build.ps1
```

The script runs the existing launcher and checks the packed patches before calling the wrapper. Equivalent build commands after tool setup are

```powershell
java bridge/Launcher.java setup
java bridge/Launcher.java packed-check
Push-Location android
.\gradlew.bat assembleDebug --stacktrace
Pop-Location
```

If archive.apache.org fails during setup, get the Maven 3.9.9 binary ZIP and checksum from [Maven Central](https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.9/), verify the archive, extract into tools so tools/apache-maven-3.9.9/bin/mvn.cmd exists and retry. No global Maven or Gradle required. Forge is a separate ignored clone at engine/FORGE_COMMIT, with local changes from engine/patches. Preserve that checkout if a fetch is interrupted. Move an incomplete checkout aside before retrying.

The default is the public build with online play off. AGP 8.13.2, Gradle 8.14.3, Java 17, min API 26, compile/target 36. Output is `android/app/build/outputs/apk/debug/app-debug.apk`. Keep the generated debug key private and stable between builds. Debug builds expose WebView debugging over authorized ADB.

## Device workflow

Enable USB debugging, connect the SM-X200 and authorize this computer. Run these from the same terminal. Set ANDROID_SERIAL if more than one device is authorized.

```powershell
adb devices -l
.\scripts\android-install.ps1
.\scripts\android-run.ps1
.\scripts\android-profile.ps1
.\scripts\android-logs.ps1
```

Installation uses only `adb install -r`. A signing mismatch or downgrade must stop installation. Keep the installation and data intact. Request a compatible build. Run profiling again after the cards finish loading and at gameplay milestones. The timestamped reports directory is ignored. Logs may contain deck information. Review locally before sharing. Use `-Follow` on the log script to stream until Ctrl+C.

For review builds, `android-build.ps1 -Clean` removes generated Gradle outputs first. This avoids measuring old ZIP padding left by incremental APK updates. The timer covers assembleDebug only.

## Repeat the checks

Use Node 22 or newer and adb on PATH. With just the authorized tablet selected and Home showing Server ready, run

```powershell
.\scripts\android-test.ps1
node scripts/android-smoke.mjs
.\scripts\android-profile.ps1 -IdleSample
```

The host suite runs web checks and a selection of headless Forge games with the online switch off. The smoke script temporarily forwards only the running app's debug WebView, checks Android public mode, status timing, a card lookup, a precon read and five validations. Leave Home untouched during the profile. Compare Total frames rendered and Uptime in before.txt and after.txt. Discard the first top sample. Confirm renderer attribution in bindings.txt. Check the device remains unlocked and on the same screen for both samples.

Start a non-practice Commander game with three AI rivals. With cards in hand, run `node scripts/android-smoke.mjs --table` in each orientation. Also test the hand by touch and look for clipping, overlapping actions and accidental plays. The script reads geometry and does not play the game.

## Updating from the main app

1. Start clean or preserve local work. Fetch origin, review changes to main, then merge the intended upstream revision into the contribution branch locally. Review engine/FORGE_COMMIT, engine/patches, bridge/Launcher.java, version.txt, release.properties and the desktop packaging script together.
2. Keep a single copy of bridge/src and bridge/web. Android packages these directly. Keep platform hooks behind Platform and layout behavior in common/device.js or scoped touch rules. Check new JDK APIs against Android and review Maven dependency changes against the Gradle declarations.
3. For a changed Forge pin or removed patches, preserve the old engine/forge outside the checkout and let setup create a fresh one. Rebuild with android-build.ps1. Check the packed resources and version, then run android-test.ps1 with Node 22 on PATH.
4. Update the tablet using the same debug key. Check existing decks, new UI, card availability and a four-seat match in both orientations. Compare metrics using the same device, orientation, saved state and interaction sequence. Keep APKs, keys, logs and local SDK configuration out of Git.
