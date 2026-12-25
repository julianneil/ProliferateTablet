# Android tablet branch summary

Target: `julianneil/ProliferateTablet`, branch `android-tablet-optimization`. Preserve upstream main and the shared engine/UI; Android remains a thin native host. Online mode stays off.

- Recreate Android packaging for upstream 0.3.4 with in-place install scripts and local profiling/smoke helpers.
- Retain shared rules, AI, deck formats, saved-deck handling and desktop paths; isolate Android host differences.
- Add tablet image/layout handling and regression coverage.
- Fix the observed turn-39 Integer-to-Long adapter crash in the tracked Forge Card patch, preserving long accumulation/clamping; add focused temporary-P/T regression tests to the Android test selection.
- Clean APK install/hash and exact Android accessor checks passed. Shared suite: 2,533 checks, 39 Java tests. Two constrained desktop games passed.
- Physical Deck Lab, saved-deck round trip, native picker selection/import/save/export and game rotation/resume passed. The seeded four-player tablet AI match finished normally on turn 43 in 16 min 50 s; a fresh human game accepted Keep and played Island. Extended retention and exhaustive human-play coverage remain unverified, not blanket passes.

Performance limitations and raw-measurement interpretation are documented in ANDROID_OPTIMIZATION_REPORT.md and ANDROID_KNOWN_ISSUES.md. This branch is not a multiplayer release or a claim that graphics/jank issues are resolved.
