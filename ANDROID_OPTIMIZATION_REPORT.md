# Tablet profiling and optimization report

Device: Samsung Galaxy Tab A8 SM-X200, Android 13/API 33. Shared Java engine and shared WebView UI retained; no rules/AI simplification or enabled online mode.

## Measured windows

| Window | Measurement | Interpretation |
| --- | --- | --- |
| Corrected APK activity launch | 1,566 ms ActivityManager TotalTime | Activity startup only, not full card/engine readiness |
| Home idle | PSS 482,545 KiB; RSS 619,444 KiB; Java 184,036 KiB; native 97,632 KiB; graphics 80,624 KiB | App accounting, not Java live heap alone |
| Home idle rendering | Two new frames over 10.52 s | Event-driven idle rendering works; not a 60 FPS benchmark |
| Home / Deck Lab callbacks | Each 601 requestAnimationFrame callbacks in approximately 10.007 s; p50 16.7 ms, p95/p99 16.8 ms | Approximately 60 Hz JS callback cadence, not presented FPS |
| Action burst | 63 actions over 33.24 s; gfxinfo 667 frames, 662 janky; p50/p90/p95/p99 53/150/150/200 ms | Rapid tabs/navigation/scrolling, not steady play |
| Original failed AI match, turn 17 | PSS 1,301,495 KiB; RSS 1,384,976 KiB; graphics 880,096 KiB; Java 218,580 KiB; native 66,092 KiB | Separate older-match window; cannot compare directly with idle |
| Original AI CPU | Observed 69-170% aggregate CPU | Multi-core aggregate can exceed 100% |
| Corrected live match, 16:16 snapshot | App PSS 1,511,623 KiB; RSS 1,567,468 KiB; graphics 1,101,964 KiB; Java 206,000 KiB; native 77,948 KiB | Growth during a match is still a serious concern |
| Associated live renderer | PSS 259,773 KiB; RSS 307,976 KiB; graphics 0 KiB | ActivityManager explicitly associates this WebView renderer with the app; separate accounting |
| Corrected game CPU window | Ten one-second samples after excluding first top snapshot: app mean 191.3% (117-301%); associated renderer mean 66.8% (35-97%) | Multicore CPU usage, separate processes |
| Corrected game counted-frame window | 436 additional gfxinfo frames over 10.533 s; 401 marked janky (91.97%) | 41.39 counted completions/s, **not** measured presented FPS |
| Corrected full tablet game | 43 turns, 1,010,193 ms, Corvina won by combat damage | Natural completion beyond original turn-39 failure; seed 20261224 |
| Later sampled game peak | App PSS 1,940,714 KiB; graphics 1,472,008 KiB | App only; not combined with renderer |
| Five seconds after returning Home | PSS 783,600 KiB; RSS 781,580 KiB; graphics 346,260 KiB; Java 206,180 KiB; native 69,292 KiB | Substantial release, but not back to initial idle baseline; no long-term leak conclusion |
| Thermal / battery snapshot | Status 0; 26.9 C; USB connected, battery 100% | No throttling indication then; battery drain not measured |
| Desktop four-seat stress, 448 MB cap | 39-turn pod 22 s, peak sampled live 288 MB; 46-turn watch 35 s, peak 282 MB; after both 185 MB vs 178 MB initially | Host engine regression/limited retention evidence, not tablet performance |

Idle top samples were mostly 3-4% with intermittent 16-24% bursts. Neither top snapshots nor gfxinfo percentiles establish sustained presented FPS. GPU percentile values at the 4,950 ms sentinel must not be reported as real GPU timings.

The live-match cumulative gfxinfo snapshot (including earlier interactions since the last reset) reported 22,743 frames, 95.32% janky, and 34/48/77/150 ms p50/p90/p95/p99. Do not label those cumulative values as an isolated steady-game window. The live thermal snapshot remained status 0 at 27.0 C.

## What changed

Existing tablet work adds small image requests/fallbacks, mobile table layout and less idle rendering/status work. The follow-up crash fix changes only temporary P/T accumulation and retains clamped long arithmetic. The installed Android accessors and focused regressions passed; no additional rendering optimization is claimed.

## Remaining performance work

1. Separate Java, native, graphics and explicitly associated WebView-renderer memory during equivalent game states and after returning Home.
2. Capture presentation/compositor evidence for steady gameplay and burst navigation; callback cadence is only a supporting measure.
3. Investigate image/compositor retention and excessive redraws before changing assets or rules. Compare identical seeded inputs and preserve the original appearance.
4. Run consecutive natural tablet games and longer battery/thermal windows. Desktop stress and a single tablet match are insufficient to certify long-term retention.

Local ignored reports contain raw meminfo, gfxinfo, top, logcat and interaction samples. ANDROID_TEST_RESULTS.md records pass/fail scope; ANDROID_KNOWN_ISSUES.md records unresolved coverage.
