# Android verification

## Automated results

| Run | Result | Scope |
| --- | --- | --- |
| Unchanged tree, assembleDebug | Failed | 12 compileBridge errors for excluded ProliferateMain. Fixed in the recreated module. |
| Shared UI, Node 22.24.0 | Passed | 2,530 original checks, 2,533 after adding small image, fallback and inspection coverage |
| scripts/android-test.ps1 | Passed | 35 named Java tests using ForgeHeadlessGui and online off. Includes all 184 precons, rematch, cost and mana selection, card search, import formats and file routes. |
| Desktop JVM after StackCost compatibility fix | Passed | newCardCosts, shortCostSays, castableCommander, castableTreasures, castableReasons, chainXSpell, chainTax, commanderPod, deckImport, platformSeams |
| Constrained JVM stress, baseline engine | Passed | memoryPod4 at 448 MB with headless GUI and online off. Two consecutive four-player games. |
| DEX scan | Review | API 33 flagged 102 reference groups and API 26 flagged 112, including desktop code. See ANDROID_KNOWN_ISSUES.md. |
| Clean debug assembly and apksigner verification | Passed | 41 Gradle tasks. Version 0.3.4 (304), app.proliferate, min 26, target 36. Installed base APK hash matches local output. |

The 35 tests also cover attack choices and commander damage, multiple blockers, triggered and activated abilities, repeated triggers, token swarms, replacement counters, X targets, opponent exile, commander zones, stack resolution after concession, player elimination, undo under pressure and turn progression. The first two runs of sameTriggersBig took 98.3 and 102.6 s and logged AI evaluation timeouts. Both reached their assertions successfully. This is a responsiveness concern.

For the constrained run, the host JVM had 178 MB live after card initialization. One scripted seat against three AIs completed 39 turns with 680 decisions in 32 s, peak sampled live heap 288 MB. Watch mode then completed 46 turns in 40 s, peak 280 MB. After each game live heap was 185 MB. Sampling forces GC every three seconds. This gives limited retention evidence only. To reproduce after setup in PowerShell with the same Forge version

```powershell
. .\scripts\android-common.ps1
$bridge = (Resolve-Path bridge).Path
$jar = (Get-Item engine/forge/forge-gui-desktop/target/*-jar-with-dependencies.jar).FullName
Push-Location engine/forge/forge-run
try {
    java -Xmx448m '-Dproliferate.online=off' '-Dproliferate.forgeGui=headless' '-Dfile.encoding=UTF-8' -cp "$bridge\build;$jar" mtgar.bridge.LiveTests $bridge memoryPod4
} finally { Pop-Location }
```

## Physical device

SM-X200, API 33, USB debugging. Baseline launched from a fresh install. Subsequent installs used adb install -r. The final public build served the shared UI, the 34,469-card and 864-token archives and local WebSocket games. Home advertised the tablet layout and online off. The API smoke test found Sol Ring, fetched Mutant Menace and validated its 100 cards with The Wise Mothman five times per run. A temporary test deck was created and edited through the local API, read back after two in-place updates and moved to the app's trash. No existing deck was overwritten.

The baseline four-seat game reached the keep decision, passed through three AI turns, drew to eight cards, and accepted two taps to play Opulent Palace. The battlefield contained the land and the hand returned to seven. This test game was stopped via the local app route.
