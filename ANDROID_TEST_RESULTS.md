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

## Graphics and layout follow-up (2026-12-24)

- Shared web suite: **2,544 checks passed**, including completed-entrance backing-store/listener cleanup, unchanged-caption DOM/fitting preservation, and stack-cache invalidation for resized space, changed text/font/card geometry, replacement nodes, changed top item, empty stacks and overflow without a resize.
- Android build and signing verification passed. Natural-run APK: 57,030,230 bytes; installed and local SHA256 both `ac441c78af2c98cc8ad4a48f3a19e19be66f771c9e3532a1fbccc3358365c1c0`. Served commander, caption and stack sources were also checked for the actual changes.
- Physical GPU retention check: the old build added 811,500 KiB app graphics during twelve completed full-resolution entrances with a retained abort controller. The fixed build released 48,396 KiB instead. These used different underlying paused boards, not an identical whole-game replay.
- On the natural-run installed APK, twelve natural entrances, skip, abort and already-aborted checks passed. Canvas dimensions were 1920x1200 while active and zero after finish; layers were detached and late image results did not restart cancelled effects. Detailed GPU dumps then contained zero full-screen shared images, without forced JS garbage collection.
- Early-game CPU/timeline profiling showed substantially less caption fitting and lower cumulative layout time, but different ending turns and high native counted-frame jank prevent a sustained-FPS claim. See ANDROID_OPTIMIZATION_REPORT.md for the exact windows.
- That optimized four-seat match finished naturally on **turn 40**, Corvina winning, in 1,030,648 ms (17 min 10.65 s), including the brief effect-check pause. Sampled app peak: PSS 938,709 KiB, graphics 421,844 KiB; game-over PSS 845,272 KiB. The monitor had a sampling gap between turns 11 and 32; these are observed peaks. No turn cap or game error; no fatal exception, ANR or OOM signature was found in the captured app log.
- Late turn-39 profile: app mean 180.1%, associated renderer mean 68.3%; 335 counted frames over 10.456 s, 303 janky (90.45%). Thermal status 0. This does **not** pass a smooth-gameplay or presented-FPS target.
- Rematch started without restarting the app, then was deliberately stopped. After returning Home, PSS 705,780 KiB, graphics 284,240 KiB.
- Conservative stack-cache hardening additionally measures list overflow and item height. Final APK: **57,030,239 bytes**, installed/local SHA256 `ad237256b4b6ba2b91224bf851bb575cbf2ce4ce0570de91b932838ba36514a7`. It passed the twelve-entrance/skip/abort checks again, plus a real styled on-device overflow fixture: unchanged panel dimensions, restored room, full-text tooltip and expanded touch text scrolling. This final incremental APK had focused device verification, not a second completed natural game.
- Crowded turn-23 landscape screenshot/geometry: separate panel regions, five hand cards without lower-edge clipping, 44 px minimum zone controls. The final APK repeated the table smoke with seven cards, zero clipping and 44 px controls. Full compact-caption targets/reasons were verified in Log; auto-fit remains, not freely movable panels.
- The one original saved deck's count and text SHA256 matched across the final in-place update. Restored Deck Lab's leftover test-draft selection to the original example deck without editing that deck. The short final watch test was deliberately stopped; app left on Home.
- Final read-only Android smoke: online off, Sol Ring lookup, five 100-card import checks passed; status median 17 ms, precon fetch 59 ms, validation 114-125 ms. Subsequent Home GPU dump: zero full-screen images, 45.95 MiB shared images; app PSS 540,046 KiB, graphics 136,832 KiB.

## Human playtest and two touch fixes (2026-12-24)

- The human-controlled Scion of the Ur-Dragon match finished normally on turn 37, with the human winning, in 3,569,741 ms (59 min 29.741 s, including waiting). Recording began on turn 5: 228 state samples and 57 telemetry samples. No captured game error, JavaScript exception, fatal/OOM/ANR marker or monitor reconnection.
- This was not a smooth-gameplay pass: 6,389 of 8,379 native counted frames after attachment were janky (76.25%), including the result-screen window. Sampled peaks: app PSS approximately 952.75 MiB, graphics 449.16 MiB, combined app/associated-renderer PSS 1,225.75 MiB. These are not presented FPS or proof of a remaining leak.
- User reports: unreadable/insufficiently scrollable Necromancy details and lands hidden behind tapped overlapping lands. The original twelve-land row exposed only about 2 px of one land and overflowed its fixed zone.
- Touch previews now expose complete rules in a bounded scrollable text region. Late images update only the image, leaving the rules scroller intact. Refreshes preserve the reading position; unchanged pinned Details keep their DOM instead of rebuilding or replaying the entrance animation.
- In the full-size touch layout, the human's lands reserve a tapped card's width, stay separate and scroll horizontally inside their existing zone when crowded. Tapping does not move neighboring lands. Pile counts remain inside the clipped scrolling row. Mouse and compact phone land-stack layouts are unchanged.
- Shared web suite: **2,560 checks passed**, including sixteen focused tablet-interaction checks and related-token refresh coverage. Android assembly and signing verification passed. Final APK: **57,030,754 bytes**, installed/local SHA256 `1b22470e2d9f899e06b1a07aab02cc0d72edfde7316c7ac2e5b273e52d8581d8`.
- Two consecutive on-device verification runs used the captured final board in an isolated table with a fake socket, not a live engine match. Android input taps opened Necromancy and Details; WebView touch gestures reached the full text's end (535 rendered characters, 245 px content in 156 px space, scrollTop 88.67 px). A new priority question preserved the identical Details body and its 173.33 px reading position. Reading sent no play answer.
- The styled twelve-land fixture had a 251 px zone and 1,150 px scrollable content. Faces did not overlap. Physical Android taps selected the intended Path of Ancestry, Haven of the Spirit Dragon and Unclaimed Territory payment options after touch scrolling; all land-slot positions stayed within 1 px of their starting positions across tap-state changes.
- All three saved deck texts matched the pre-install snapshot exactly across in-place updates. Verification recorded no JavaScript exceptions, unmounted its isolated table and removed its own ADB forward. The app was left on Home. No full natural game was repeated after these two UI fixes.
- Further observations remain separate: undo snapshots paused after taking 563 ms early in the human match; Freyalise and Killian logged nonfatal default-confirmation AI warnings. The additional Necromancy "Playable now" report remains unconfirmed without the graveyard/decision state at that moment; its reanimation target belongs to the battlefield-entry trigger, not the cast.
