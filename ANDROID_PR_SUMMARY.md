# Android tablet branch summary

Target: `julianneil/ProliferateTablet`, branch `android-tablet-optimization`. Preserve upstream main and the shared engine/UI; Android remains a thin native host. Online mode stays off.

- Recreate Android packaging for upstream 0.3.4 with in-place install scripts and local profiling/smoke helpers.
- Retain shared rules, AI, deck formats, saved-deck handling and desktop paths; isolate Android host differences.
- Add tablet image/layout handling and regression coverage.
- Fix the observed turn-39 Integer-to-Long adapter crash in the tracked Forge Card patch, preserving long accumulation/clamping; add focused temporary-P/T regression tests to the Android test selection.
- Clean APK install/hash and exact Android accessor checks passed. Shared suite: 2,533 checks, 39 Java tests. Two constrained desktop games passed.
- Physical Deck Lab, saved-deck round trip, native picker selection/import/save/export and game rotation/resume passed. The seeded four-player tablet AI match finished normally on turn 43 in 16 min 50 s; a fresh human game accepted Keep and played Island. Extended retention and exhaustive human-play coverage remain unverified, not blanket passes.
- Fix completed commander entrances retaining full-resolution GPU canvases through the game signal. Remove retaining listeners and pending work, zero backing stores and reject late image results. Physical twelve-effect stress and natural/skip/abort checks passed without disabling or lowering-resolution effects.
- Cache unchanged watch captions and fitted stack text while preserving resize, content/font/geometry invalidation, overflow fitting and full-text access. Auto-fit remains; no movable-panel redesign. The updated shared web suite passes 2,544 checks.
- Optimized natural tablet game completed on turn 40; observed peak graphics 421,844 KiB versus 1,472,008 KiB previously (about 71% lower, different game outcome and sampling gaps). Rematch, crowded-board geometry, full-detail access and final installed-APK checks passed; saved deck unchanged and tablet left on Home. Native counted-frame jank remains high.

Performance limitations and raw-measurement interpretation are documented in ANDROID_OPTIMIZATION_REPORT.md and ANDROID_KNOWN_ISSUES.md. This branch fixes a demonstrated graphics leak and reduces redundant layout work; it is not a multiplayer release or a sustained-60-FPS certification.
