# Tablet profiling and optimization report

Device: Samsung Galaxy Tab A8 SM-X200, Android 13/API 33. Shared Java engine and shared WebView UI retained; no rules/AI simplification or enabled online mode.

## Measured windows

This first table records the crash-fixed build **before** the graphics/layout follow-up. Updated GPU and natural-game measurements follow below.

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

Existing tablet work adds small image requests/fallbacks, mobile table layout and less idle rendering/status work. The crash fix changes only temporary P/T accumulation and retains clamped long arithmetic.

The graphics follow-up removes each completed commander entrance's abort listener, cancels its pending startup work, clears image callbacks and explicitly zeroes both canvas backing stores. Natural completion, skip, abort and already-aborted signals all use the same cleanup. Late image results cannot restart a finished effect. Effect resolution, drawing, timing, rules and AI are unchanged.

Watch captions retain their DOM and fitted layout until the desired caption HTML changes; the existing ResizeObserver still refits on resize. Stack text retains its fitted clamps only when paragraph identity/order, top item, text, available dimensions, card height and font are unchanged. Font loading invalidates that cache. Existing full-text tooltips and overflow fitting remain intact; this is not a movable-panel redesign.

## Graphics leak evidence and controlled checks

Detailed WebView GPU memory dumps identified retained `CanvasResourceRaster` shared images, rather than a large native HWUI cache or an explosion of composited DOM layers. The old entrance registered `{once: true}` on the game's long-lived abort signal but did not remove that listener after natural completion. The signal therefore retained the cleanup closure and its detached full-screen canvases.

At turns 18-19, the old build held 32 full-screen 1920x1200 RGBA images (281.25 MiB), within 359.13 MiB of GPU shared images. The renderer's tile memory was only 76.88 MiB.

The controlled workload played twelve identical short Mothman entrances, speed 2 and seeds 100-111, retaining one un-aborted controller after completion. Both builds used 1920x1200 backing stores and removed their DOM canvases. The underlying paused boards differed (old turn 26, fixed turn 6), so these are effect-retention checks, not equivalent whole-game or FPS benchmarks.

| App measurement, KiB | Old build | Fixed build |
| --- | ---: | ---: |
| Graphics before twelve entrances | 1,100,796 | 146,124 |
| Graphics after twelve entrances | 1,912,296 | 97,728 |
| Graphics change | +811,500 | -48,396 |
| PSS after twelve entrances | 2,249,124 | 492,699 |

The old detailed dump contained 184 full-screen canvas images (1,617.19 MiB), within 1,693.28 MiB of shared images. The fixed dump held four full-screen images (35.16 MiB), within 100.36 MiB of shared images; these did not accumulate with completed effects. On the natural-game APK, twelve entrances plus skip, abort and already-aborted checks left **zero** full-screen shared images, 72.23 MiB of shared images overall, and 112,936 KiB app graphics. Actual detached canvases had width/height zero; the controller remained alive during measurement. No forced JavaScript GC was used to produce the result.

The subsequently installed conservative stack-overflow hardening passed those physical effect checks again. Its immediate detailed dump held two full-screen images within 101.63 MiB of shared images, not twelve effects' accumulated backing stores. After returning Home, it held zero full-screen images, 45.95 MiB shared images, 136,832 KiB app graphics and 540,046 KiB PSS. A cleared canvas does not promise immediate eviction of every transient GPU resource.

## Layout profiling

Twenty-second early-game CDP profiles used the same seed and decks, but ended on different turns (old turn 4, final turn 3). They are supporting observations, not an identical message replay or a sustained presentation benchmark.

| Cumulative timeline time, ms | Old | Final |
| --- | ---: | ---: |
| BeginMainFrame | 6,276.11 | 4,390.52 |
| FireAnimationFrame | 4,099.12 | 2,512.02 |
| UpdateLayoutTree | 3,267.29 | 2,142.85 |
| Paint | 507.88 | 269.49 |

CPU samples below `drawCaps` fell from 635 to 41, and below `fitCaps` from 617 to 38. Stack fitting remains a hot path (450 versus 407 samples); its cache avoids redundant clamp writes but still checks geometry. These samples are not elapsed milliseconds. Native counted-frame jank remained high in early testing and must not be presented as smooth 60 FPS. GPU percentile values at the 4,950 ms sentinel remain invalid as real GPU timings.

## Optimized natural tablet match

Seed 20261224, example-mutant-menace against Revenant Recon, Food and Fellowship and Swell the Host. The optimized game finished naturally on **turn 40**, Corvina winning, after 1,030,648 ms (17 min 10.65 s), including the brief controlled-effect pause. No turn-cap termination or game error occurred. The earlier crash-fixed run finished on turn 43, so this is not an identical full-game replay despite the same seed and decks.

| Observed app measurement, KiB | Before graphics fix | Optimized natural run |
| --- | ---: | ---: |
| Sampled peak PSS | 1,940,714 | 938,709 |
| Sampled peak graphics | 1,472,008 | 421,844 |
| Game-over PSS | 1,775,070 | 845,272 |

The observed peaks were approximately 51.6% lower PSS and 71.3% lower graphics. Sampling is not continuous: the first monitor was interrupted by a conversation turn, leaving a gap between turns 11 and 32; later sampling resumed through game over. These are observed peaks, not guaranteed maxima or controlled equal-board percentage improvements.

At turn 31, a detailed GPU dump held zero full-screen images, 75.33 MiB shared images and 32.67 MiB Skia GPU resources. App graphics was 301,056 KiB, PSS 760,863 KiB.

The late profile started on turn 39. Ten one-second samples excluding the first top snapshot gave app mean 180.1% (105-292%) and explicitly associated renderer mean 68.3% (38-114%). Over 10.456 s, gfxinfo added 335 counted frames, 303 marked janky (90.45%). **Native frame jank is not resolved**; these counters do not measure sustained presented FPS. Thermal status remained 0.

A rematch started successfully without restarting the process and was deliberately stopped. Five seconds after returning Home following that rematch: PSS 705,780 KiB, graphics 284,240 KiB. This is a different window from returning directly after the older match, and one completed game does not establish long-term multi-game retention.

## Auto-fit and detail access

The live turn-23 landscape check used a 1280x800 viewport. Top/opponents/stack/hand/actions occupied separate regions; all five hand cards were within the viewport and visible zone controls were at least 44 px high. A screenshot was inspected. The latest APK repeated the table smoke with seven hand cards, zero lower-edge clipping and 44 px zone controls.

Compact older watch captions still use ellipsis; their complete captions, targets and reasons were verified in Log. Stack and prompt text already supports tap-to-expand on touch devices. An on-device fixture using the installed fitting function and actual styles verified changed overflow without resizing, restored room, full-text tooltips and expanded text scrolling inside a fixed panel. This preserves auto-fit and full-detail access, not a guarantee that every compact card or summary displays all its text simultaneously.

## Remaining performance work

1. Separate Java, native, graphics and explicitly associated WebView-renderer memory during equivalent game states and after returning Home.
2. Capture presentation/compositor evidence for steady gameplay and burst navigation; callback cadence is only a supporting measure.
3. Continue investigating residual compositor/frame delays and geometry reads without changing assets or rules. Preserve auto-fit and inspect crowded boards for clipping and overlap.
4. Run consecutive natural optimized tablet games and longer battery/thermal windows. Desktop stress and a single optimized tablet match are insufficient to certify long-term retention.

Local ignored reports contain raw meminfo, gfxinfo, top, logcat and interaction samples. ANDROID_TEST_RESULTS.md records pass/fail scope; ANDROID_KNOWN_ISSUES.md records unresolved coverage.
