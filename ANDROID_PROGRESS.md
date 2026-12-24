# Android tablet work

Local branch `android-tablet-optimization` from clean main bf63ce7 (0.3.4). The workspace was empty before clone. No repository AGENTS files or submodules. GitHub issue search for Android returned no matches. The legacy shell last changed at 33fe800 (0.2.1). The Android plan predates the shipped Netty host, mobile UI, share intents, immersive mode, memory limits and gated online build.

- Verified SM-X200 by USB. No existing package. Stock SDK had API 35. Installed API 36 and build tools 36.0.0 alongside it. Local tools/jdk-17, tools/apache-maven-3.9.9, ignored reports/node. Gradle 8.14.3 verified.
- Launcher failed TLS at archive.apache.org. Provisioned the same Maven archive from Central, verified checksum, retried setup. Pinned Forge fetched. Original shared UI passed 2,530 Node checks.
- In progress: build original for comparison, recreate Android against current upstream and test on hardware. No push, signing or distribution.
