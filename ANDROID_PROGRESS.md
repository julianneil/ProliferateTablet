# Android tablet work

Local branch `android-tablet-optimization` from clean main bf63ce7 (0.3.4). The workspace was empty before clone. No repository AGENTS files or submodules. GitHub issue search for Android returned no matches. The legacy shell last changed at 33fe800 (0.2.1). The Android plan predates the shipped Netty host, mobile UI, share intents, immersive mode, memory limits and gated online build.

- Verified SM-X200 by USB. No existing package. Stock SDK had API 35. Installed API 36 and build tools 36.0.0 alongside it. Local tools/jdk-17, tools/apache-maven-3.9.9, ignored reports/node. Gradle 8.14.3 verified.
- Launcher failed TLS at archive.apache.org. Provisioned the same Maven archive from Central, verified checksum, retried setup. Pinned Forge fetched. Original shared UI passed 2,530 Node checks.
- Recreated Android module against current 0.3.4 and installed on the SM-X200 using in-place updates.
- Follow-up: the first AI-v-AI tablet match stopped on turn 39 with an Integer-to-Long ClassCastException in Card.getTempPowerBoost. The tracked engine/patches copy now uses explicit long accumulation for temporary power and toughness; setup reapplied it and rebuilt Forge before the clean Android build.
- Verified the corrected installed APK hash against the local output. A standalone Android diagnostic exercised the installed Card methods with empty, +4/+4, mixed, removed and overflow-clamped boosts successfully.
- Rerun passed 2,533 web checks, 39 selected Java tests, and two constrained 448 MB desktop games. Physical Deck Lab, native picker selection/import/save/export, deck preservation, and game rotation/background-resume checks passed.
- The corrected tablet's seeded four-player watch game finished normally on turn 43 after 16 min 50 s, Corvina winning by combat damage. A fresh human game then accepted Keep, played Island, ended a turn and completed a discard through native touches without restarting the app. The short test was deliberately stopped; the final Android smoke passed on Home. Long-term retention and exhaustive human/card-specific coverage remain unverified.
- Graphics pressure remains unresolved: sampled peak app PSS 1,940,714 KiB including 1,472,008 KiB graphics; five seconds after returning Home, PSS 783,600 KiB and graphics 346,260 KiB. See the optimization report for separate CPU, callback-cadence and counted-frame measurements.
- Changes are on the fork's android-tablet-optimization branch. Publish follow-up test/documentation changes only after validation; keep machine-local reports and diagnostics out of Git.
