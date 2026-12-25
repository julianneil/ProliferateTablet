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

## Crash-fix verification (2026-12-24)

- First extended tablet AI game failed on turn 39: `Integer cannot be cast to Long`, in `Card.getTempPowerBoost` during `PumpEffect` resolution.
- Changed both temporary P/T accumulators in the tracked Forge patch to explicit long sums, preserving the existing BigNum clamp. Do not edit only the ignored Forge checkout: setup restores tracked patches.
- Setup rebuilt Forge, clean assembly executed all 41 Gradle tasks, and apksigner verification passed. APK size: 50,205,719 bytes; Gradle assembly: 44.82 seconds.
- Installed via `adb install -r`; installed APK SHA256 matched `e5a4ef4b90c591d1b2aaefacd3ef63af49f005bcee73c79bca2d97be2d564183`.
- A temporary DEX diagnostic ran the installed APK's Card methods on Android: empty boosts, +4/+4, mixed signs, removal and positive overflow clamp passed. This exercises the exact failing accessors, not an equivalent replacement implementation.
- Full rerun: 2,533 web checks and 39 selected Java tests passed, including bignumTempBoost, bignumGrowth, bignumOrdinary and bignumMath.
- Constrained desktop stress rerun: 448 MB heap; four-seat pod completed 39 turns in 22 seconds, peak sampled live heap 288 MB; watch game completed 46 turns in 35 seconds, peak 282 MB. Live heap after both: 185 MB versus 178 MB initially. Desktop timings are not tablet measurements.
- On tablet, Deck Lab loaded the 100-card deck; Cards, Sample hand and Overview tabs worked. Android DocumentsUI opened from a real touch on the file control; cancellation returned to the import dialog.
- Isolated test deck creation, edit/export round trip and five repeated import validations passed. Existing saved decks were compared and unchanged; the temporary deck was moved to app trash.
- Seeded four-seat watched match (seed 20261224) started on the corrected APK. Portrait/landscape rotation retained the game. Background/resume preserved it and intentionally paused watch mode; Play resumed it.
- That tablet match **finished normally on turn 43**, with Corvina winning through combat damage. Duration: 1,010,193 ms (16 min 50 s); one recorded game, no turn-cap termination or game error. This is a fresh seed, not an exact replay of the original unknown-seed crash.
- Sampled peak app PSS was 1,940,714 KiB at turn 40, including 1,472,008 KiB graphics. At game over: 1,775,070 KiB PSS. Five seconds after returning Home: PSS 783,600 KiB, RSS 781,580 KiB, graphics 346,260 KiB. Much graphics memory released, but this does not establish long-term retention stability.
- Real native picker selection now also passed: selected a temporary 100-card deck from Downloads, received its text in the import dialog, saved to library, exported and compared the text. Existing deck text was unchanged; the test deck was moved to app trash and the temporary public file removed.
- Started a fresh four-seat human game after the full AI game without restarting the app. Native touch accepted Keep and played Island via Play land. Hand changed from eight to seven; landscape geometry remained unclipped with 44 px zone controls. Native End turn progressed to the next draw; the cleanup prompt was answered by selecting Agent Frank Horrigan and touching OK. Hand returned to seven and play advanced beyond cleanup.
- The short human test was deliberately stopped, not counted as a naturally completed game. App left on Home with no running match. Final read-only Android smoke passed: online off, Sol Ring lookup, 100-card import checks, status median 13.5 ms, precon fetch 63 ms, validation samples 97-107 ms.

A full human-played match, exhaustive card-specific touch scenarios, long-term consecutive natural games and API 26 hardware are not yet verified. Automated engine tests cover many rules scenarios but are not substitutes for physical touch testing. See ANDROID_KNOWN_ISSUES.md for performance caveats and remaining coverage.
