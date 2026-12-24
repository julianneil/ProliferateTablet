# Galaxy Tab A8 baseline

Measured over USB on an SM-X200 (Android 13, API 33, WebView 143.0.7499.34, arm64-v8a with 32-bit compatibility). Physical 1200 × 1920, 240 dpi. Landscape WebView 1280 × 728 CSS pixels, immersive table 1280 × 800. Linux MemTotal 3,567,896 KiB, consistent with the 4 GB configuration. ActivityManager reported 192 MB normal, 512 MB large heap. No app installation before testing.

## What was measured

Unmodified main bf63ce7 failed at compileBridge after 7.82 s with 12 missing ProliferateMain references. For a runnable baseline only that exclusion was removed. All results here use 0.3.4 debug, public mode. The launcher fetched Forge 50b6a8fa and applied 107 Java and 76 other changes. Packing 34,469 cards, 864 tokens and 15,133 other files took 126 s. All 76 patched resources passed packed-check.

| Metric | First install | Process restart |
| --- | ---: | ---: |
| ActivityManager cold launch, ms | 1,158 | 1,363 |
| Extract 14,967 Forge + 391 web files, ms | 5,789 | skipped |
| Engine start to loopback server, ms | 5,976 | 143 |
| Forge init before warm-up, ms¹ | 49,846 | 45,616 |
| Precon and lookup warm-up, ms | 22,801 | 21,387 |
| Combined card loading, ms | 72,647 | 67,003 |
| Engine start to warm-up complete, ms | 78,623 | 67,146 |
| Runtime used heap after warm-up, MB | 189 | 173 |

¹ Derived from Engine's combined time less TesterServer's warm-up log. Server time includes unpacking. Activity launch measures the native window. The web page and deck readiness follow on their own schedules.

The successful wrapper run took 98.587 seconds with pre-resolved dependencies. The APK was 53,788,823 bytes, preserved locally at `reports/legacy/app/build/outputs/apk/debug/app-debug.apk`. The post-load private data directory occupied 122,078 KiB, excluding APK and system-managed compiled code. This is a partial installed footprint.

## Post-load observations

One foreground Home sample after the first startup and a status probe. PSS is proportional set size in KiB. The isolated WebView process was identified via ActivityManager's app service binding.

| App PSS | Java heap PSS | Native heap PSS | Graphics PSS | Separate renderer PSS |
| ---: | ---: | ---: | ---: | ---: |
| 444,412 | 162,164 | 58,428 | 112,632 | 155,821 |

Highest observed startup app PSS in spot checks was 617,899 KiB. A four-seat game sample was 580,022 KiB. These are lower bounds for peaks. Battery was at 96%, charging, 21.1 °C, thermal status 0. No discharge rate measured.

- Twelve sequential same-origin GET /api/status requests from the debug WebView took 920, 920, 920, 921, 932, 933, 936, 941, 942, 948, 1,807 and 1,865 ms sorted. Median 934.5 ms. App log explicit GC count rose from 22 to 36 during the interval including normal polling. Individual GC durations include concurrent work.
- Mutant Menace precon read 70 ms. Five validations took 150, 145, 138, 137 and 142 ms. Each returned 100 cards and The Wise Mothman.
- Home idle with no input added 618 gfxinfo frames over 10.436 s. Mean top CPU over ten one-second intervals (discard initial sample, one core = 100%) was 104.4% app and 32.2% renderer. The cumulative startup snapshot had 4,058 janky frames of 4,109, median 38 ms and p95 89 ms. This includes startup and animation and is not a gameplay FPS measurement.
- No isolated physical AI calculation time, full match peak, sustained FPS, energy consumption or long-session leak rate was measured. Host JVM results are separate in ANDROID_TEST_RESULTS.md.

Ignored local evidence includes reports/baseline*.log and the directory named in reports/baseline-profile.log. Device and host clocks differ. Durations use a single clock per interval.
