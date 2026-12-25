# Android known issues and verification limits

## Turn-39 temporary power/toughness crash

Observed on SM-X200/API 33 in a four-player watched Commander game. While Baloth Woodcrasher's landfall pump resolved, the game stopped with `java.lang.ClassCastException: java.lang.Integer cannot be cast to java.lang.Long`.

Stack: `Card$$ExternalSyntheticLambda2.applyAsLong` -> `Card.getTempPowerBoost` -> `CardView.updatePower` -> `PumpEffect.applyPump`.

The tracked Proliferate Forge patch used `mapToLong(Pair::getLeft)` / `Pair::getRight` over Integer pairs. Explicit long accumulation removes that generated adapter path and preserves overflow clamping. The corrected installed APK's accessors passed an Android DEX diagnostic, and the desktop regressions passed. A fresh seeded four-player tablet match finished normally on turn 43 (Corvina, combat damage, 16 min 50 s); the original crash seed is unknown, so this is not an identical replay.

To reproduce the relevant desktop regression after setup:

```powershell
java bridge\Launcher.java test bignumTempBoost bignumGrowth bignumOrdinary bignumMath
```

Edit `engine/patches`, not only the ignored `engine/forge` checkout. Setup reapplies the tracked patch sources and rebuilds Forge when their fingerprint changes.

## Performance still needs optimization

The commander-canvas leak is now identified and fixed: completed effects retained their full-screen canvases through a long-lived abort listener. Twelve controlled entrances added 811,500 KiB graphics on the old build, while the fixed build released memory. Final installed cleanup checks found zero full-screen GPU shared images after natural completion, skip and abort. Caption and stack caches reduce redundant layout work without changing effect resolution or auto-fit rules. See ANDROID_OPTIMIZATION_REPORT.md for workload differences and exact measurements.

An optimized natural match now passed through turn 39 and ended on turn 40. Sampled peak app PSS was 938,709 KiB and graphics 421,844 KiB, substantially below the earlier observed peaks, but the games had different outcomes and sampling was not continuous. Native frame jank remains high: 303 of 335 counted frames marked janky over the late 10.456-second window (90.45%). Long-term consecutive-game retention and sustained presented FPS remain unverified.

Auto-fit remains unchanged in purpose. Crowded landscape panels and hand/control clipping were checked, and touch-expanded stack details/complete caption Log entries were verified. Compact cards and older captions still summarize or truncate visually; full details remain available through inspection, expansion or Log. This is not a guarantee of zero visual truncation in every format, orientation or crowded board.

The following historical numbers are from before that graphics/layout follow-up, not its current memory footprint.

- First failed match reached about 1.30 GB app PSS, including approximately 880 MB graphics. This is a measurement, not proof of a leak.
- Corrected match also grew: the 16:16 app snapshot was 1,511,623 KiB PSS, including 1,101,964 KiB graphics, plus 259,773 KiB PSS in the explicitly associated renderer. Fixing the P/T crash did not fix graphics pressure.
- Later sampled app peak: 1,940,714 KiB PSS, graphics 1,472,008 KiB. Five seconds after returning Home: PSS 783,600 KiB, graphics 346,260 KiB. Release occurred, but the post-game snapshot remained above the initial idle baseline; longer equivalent-state retention runs are needed.
- Corrected build idle sample: 482,545 KiB PSS, 619,444 KiB RSS, 80,624 KiB graphics, 184,036 KiB Java heap. Only two new app frames were counted over 10.52 seconds. A mostly idle UI should not render 60 frames/second.
- Home and Deck Lab requestAnimationFrame samples each delivered about 60 callbacks/second, with 16.7 ms median and 16.8 ms p95 intervals. This measures JS callback scheduling, not presented FPS.
- Controlled 33.24-second navigation/tab/scroll burst (63 actions): app gfxinfo counted 667 frames, 99.25% marked janky, with 53/150/150/200 ms p50/p90/p95/p99 timings. That burst is deliberately heavier than ordinary play. WebView/compositor attribution and anomalous GPU timing buckets require further profiling; do not convert these percentiles into an average FPS.
- Recorded thermal status was 0 (no throttling indication), battery temperature 26.9 C while USB-connected at 100%. This is not a battery-drain test.
- sameTriggersBig passes its assertions but logs AI evaluation timeouts; a passed test does not establish acceptable responsiveness.

## Human playtest follow-up

A complete human-controlled Scion Commander game now finished normally on turn 37. The monitored window still marked 76.25% of 8,379 native counted frames as janky; app PSS peaked at 952.75 MiB, graphics at 449.16 MiB and combined app/renderer PSS at about 1.20 GiB. No captured game error, JavaScript exception, fatal exception, ANR or OOM signature. Neither AI/rendering attribution nor a smooth-gameplay target is established.

The two reported touch issues are fixed and have focused device verification: complete card rules scroll in the touch preview and Details preserve their reading position, while the human's lands in the full-size touch layout occupy stable non-overlapping slots and scroll sideways inside their own zone when crowded. The mouse layout, compact phone stacks, engine rules and AI are unchanged. Two isolated on-device board replays passed; a full natural game on this latest APK remains to be tested. See ANDROID_TEST_RESULTS.md for the APK hash and exact verification.

Additional observations to investigate separately:

- Undo snapshots were paused after taking 563 ms with one battlefield card early in the human match.
- Freyalise and Killian used default AI confirmation methods. These were nonfatal warnings, not confirmed incorrect plays.
- Necromancy appeared in "Playable now" but the user reported no usable target/effect. Casting the enchantment does not itself target; its battlefield-entry trigger targets a creature card in a graveyard. The recorded state samples lack the relevant graveyard/decision history, so the specific cause is unconfirmed. No engine or playability-indicator change was made for this third report.

## Outstanding physical coverage

Native file selection/import/save/export now passed, along with fresh-match Keep, land play, End turn, cleanup-discard touches and one complete human-played match. Exhaustive mana/target/blocking gestures, long-term multi-match retention and minimum-API hardware need separate verification. Default online mode remains off; multiplayer is intentionally not enabled or tested.

DEX reference scanning flagged 102 reference groups at API 33 and 112 at API 26, including packaged desktop code. A reference is not proof that the Android entry path calls it. Exercise remaining Android paths and inspect reachable references before claiming minimum-API compatibility; do not remove shared desktop functionality merely to silence the scan.
