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

- First failed match reached about 1.30 GB app PSS, including approximately 880 MB graphics. This is a measurement, not proof of a leak.
- Corrected match also grew: the 16:16 app snapshot was 1,511,623 KiB PSS, including 1,101,964 KiB graphics, plus 259,773 KiB PSS in the explicitly associated renderer. Fixing the P/T crash did not fix graphics pressure.
- Later sampled app peak: 1,940,714 KiB PSS, graphics 1,472,008 KiB. Five seconds after returning Home: PSS 783,600 KiB, graphics 346,260 KiB. Release occurred, but the post-game snapshot remained above the initial idle baseline; longer equivalent-state retention runs are needed.
- Corrected build idle sample: 482,545 KiB PSS, 619,444 KiB RSS, 80,624 KiB graphics, 184,036 KiB Java heap. Only two new app frames were counted over 10.52 seconds. A mostly idle UI should not render 60 frames/second.
- Home and Deck Lab requestAnimationFrame samples each delivered about 60 callbacks/second, with 16.7 ms median and 16.8 ms p95 intervals. This measures JS callback scheduling, not presented FPS.
- Controlled 33.24-second navigation/tab/scroll burst (63 actions): app gfxinfo counted 667 frames, 99.25% marked janky, with 53/150/150/200 ms p50/p90/p95/p99 timings. That burst is deliberately heavier than ordinary play. WebView/compositor attribution and anomalous GPU timing buckets require further profiling; do not convert these percentiles into an average FPS.
- Recorded thermal status was 0 (no throttling indication), battery temperature 26.9 C while USB-connected at 100%. This is not a battery-drain test.
- sameTriggersBig passes its assertions but logs AI evaluation timeouts; a passed test does not establish acceptable responsiveness.

## Outstanding physical coverage

Native file selection/import/save/export now passed, along with fresh-match Keep, land play, End turn and cleanup-discard touches. A complete human-played match, exhaustive mana/target/blocking gestures, long-term multi-match retention and minimum-API hardware need separate verification. Default online mode remains off; multiplayer is intentionally not enabled or tested.

DEX reference scanning flagged 102 reference groups at API 33 and 112 at API 26, including packaged desktop code. A reference is not proof that the Android entry path calls it. Exercise remaining Android paths and inspect reachable references before claiming minimum-API compatibility; do not remove shared desktop functionality merely to silence the scan.
