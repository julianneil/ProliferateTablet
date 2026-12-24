// Proliferate for Android: the app module (docs/ANDROID-PLAN.md 5.2).
//
// The bridge (bridge/src) and Forge come from the PC build, nothing is ported to Gradle:
//   compileBridge/bridgeJar  javac on bridge/src (including launcher helpers used by the shared server) -> build/bridge/bridge.jar
//   Forge                    engine/forge/forge-{core,game,ai,gui}/target/*.jar (java bridge/Launcher.java setup builds them)
//                            + their Maven dependencies below, same versions as Forge's poms (not forge-gui-desktop: Swing)
//   packContent              assets: forge-res.zip (engine/forge/forge-run/res minus music, skins, sound, card-name
//                            translations), web.zip (bridge/web minus the table's test fixtures), decks-seed/, content.properties
// Signing: a release build is signed when %USERPROFILE%\.proliferate-release\android-signing.properties exists
// (storeFile, storePassword, keyAlias, keyPassword; outside the repository). Otherwise assembleRelease is unsigned.
// Build flavour (2026-12-17): gradlew assembleRelease = the public build (release.properties online=off in bridge.jar:
// Play with friends says "Coming soon", no online networking, invite links not registered). gradlew assembleRelease
// -Pfriends=true = the friends build: online=on in bridge.jar's release.properties, BuildConfig.ONLINE = true, the invite
// links registered, and the APK named Proliferate-<version>-android-friends.apk. Same application id and the same
// release signing for both (the signing file above is only read, never changed).

import java.security.DigestOutputStream
import java.security.MessageDigest
import java.util.Properties

plugins {
    id("com.android.application")
}

val repo: File = rootProject.projectDir.parentFile
val appVersionText: String = File(repo, "version.txt").readText().trim()
val forgeVersion = "2.0.17-SNAPSHOT"
val forgeDir = File(repo, "engine/forge")
fun forgeJar(module: String) = File(forgeDir, "$module/target/$module-$forgeVersion.jar")
val forgeDesktopJar = File(forgeDir, "forge-gui-desktop/target/forge-gui-desktop-$forgeVersion-jar-with-dependencies.jar")

/** 0.2.0 -> 200 (major*10000 + minor*100 + patch), plan 4. */
fun versionCodeOf(v: String): Int {
    val p = v.substringBefore('-').split('.').map { it.toIntOrNull() ?: 0 } + listOf(0, 0, 0)
    return p[0] * 10000 + p[1] * 100 + p[2]
}

val signingProps = File(System.getProperty("user.home"), ".proliferate-release/android-signing.properties")

/** 2026-12-17: -Pfriends=true = the friends build (online play on); anything else = the public build. */
val friends: Boolean = (findProperty("friends") as String?)?.trim()?.lowercase() in setOf("true", "on", "yes", "1")

android {
    namespace = "app.proliferate"
    compileSdk = 36
    buildToolsVersion = "36.0.0"   // the SDK set in docs/ANDROID-PLAN.md 5.1 (AGP would fetch its own default otherwise)

    defaultConfig {
        applicationId = "app.proliferate"
        minSdk = 26
        targetSdk = 36
        versionCode = versionCodeOf(appVersionText)
        versionName = appVersionText
        buildConfigField("boolean", "ONLINE", friends.toString())   // 2026-12-17: the friends build (MainActivity: invite links)
        manifestPlaceholders["onlineLinks"] = friends.toString()      // AndroidManifest.xml: the invite-link alias
    }

    signingConfigs {
        if (signingProps.isFile) {
            create("release") {
                val p = Properties()
                signingProps.inputStream().use { p.load(it) }
                storeFile = File(p.getProperty("storeFile"))
                storePassword = p.getProperty("storePassword")
                keyAlias = p.getProperty("keyAlias")
                keyPassword = p.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false   // v1: no R8 (Forge uses reflection; see proguard-rules.pro for later)
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (signingProps.isFile) signingConfig = signingConfigs.getByName("release")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    androidResources {
        noCompress += listOf("zip")   // forge-res.zip / web.zip are zips already; stored = Unpacker can size them
    }

    packaging {
        resources {
            excludes += listOf(
                "META-INF/*.SF", "META-INF/*.DSA", "META-INF/*.RSA", "META-INF/INDEX.LIST", "META-INF/DEPENDENCIES",
                "META-INF/LICENSE*", "META-INF/NOTICE*", "META-INF/*.md", "META-INF/io.netty.versions.properties",
                "META-INF/versions/**", "META-INF/maven/**", "META-INF/native-image/**", "META-INF/proguard/**",
                "**/module-info.class", "license/**", "about.html",
            )
            // META-INF/services/** stays: tinylog and slf4j find their implementations through it
        }
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

// 2026-12-17: the friends build's APK has its own name (Proliferate-<version>-android-friends.apk; debug: ...-debug.apk),
// so it is never mistaken for the public one. The public build keeps AGP's usual name (app-release.apk).
if (friends) {
    @Suppress("DEPRECATION")
    android.applicationVariants.all {
        val debugSuffix = if (buildType.name == "release") "" else "-" + buildType.name
        outputs.all {
            (this as com.android.build.gradle.internal.api.BaseVariantOutputImpl).outputFileName =
                "Proliferate-$appVersionText-android-friends$debugSuffix.apk"
        }
    }
}

// ---------------------------------------------------------------------------------------------------- the bridge

val bridgeClasses = layout.buildDirectory.dir("bridge/classes")
val compileBridge = tasks.register<JavaCompile>("compileBridge") {
    description = "Compiles bridge/src for the app (including storage diagnostics from ProliferateMain)."
    source = fileTree(File(repo, "bridge/src")) {
        include("**/*.java")
        exclude("mtgar/bridge/ScriptedGame.java",
            "mtgar/bridge/SnapshotGame.java", "mtgar/bridge/Client.java")
    }
    // the desktop jar only to compile (LiveGame names forge.GuiDesktop, never used on the phone: Platform.setForgeGui)
    classpath = files(forgeDesktopJar)
    destinationDirectory.set(bridgeClasses)
    sourceCompatibility = "17"
    targetCompatibility = "17"
    options.encoding = "UTF-8"
    options.release.set(17)
    options.compilerArgs.add("-nowarn")
    doFirst {
        if (!forgeDesktopJar.isFile) throw GradleException("Forge is not built: run java bridge/Launcher.java setup first")
    }
}

val bridgeJar = tasks.register<Jar>("bridgeJar") {
    description = "bridge.jar with version.txt and release.properties inside (as tools/package-app.ps1)."
    dependsOn(compileBridge)
    from(bridgeClasses)
    from(File(repo, "version.txt")) { into("mtgar/bridge") }
    from(File(repo, "release.properties")) {
        into("mtgar/bridge")
        // 2026-12-17: the build flavour (Release.onlineEnabled): online=on only with -Pfriends=true
        val flag = if (friends) "online=on" else "online=off"
        filter { line: String -> if (Regex("^\\s*online\\s*=.*").matches(line)) flag else line }
    }
    inputs.property("friends", friends)
    archiveFileName.set("bridge.jar")
    destinationDirectory.set(layout.buildDirectory.dir("bridge"))
    isPreserveFileTimestamps = false
    isReproducibleFileOrder = true
}

// The launcher applies engine/patches before Maven compiles forge-game. Use that jar directly.
// Two independent inputs keep a frontend edit from re-reading every Forge file.
val forgeContent = tasks.register<Zip>("forgeContent") {
    from(File(forgeDir, "forge-run/res")) {
        exclude("music/**", "skins/**", "sound/**", "**/_cardsync/**", "**/cardsync-check.json", "languages/**/cardnames-*")
    }
    archiveFileName.set("forge-res.zip")
    destinationDirectory.set(layout.buildDirectory.dir("content"))
    isPreserveFileTimestamps = false
    isReproducibleFileOrder = true
    includeEmptyDirs = false
}
val webContent = tasks.register<Zip>("webContent") {
    from(File(repo, "bridge/web")) {
        exclude("app/table/fixtures/**", "**/standalone.html", "**/preview.html")
    }
    archiveFileName.set("web.zip")
    destinationDirectory.set(layout.buildDirectory.dir("content"))
    isPreserveFileTimestamps = false
    isReproducibleFileOrder = true
    includeEmptyDirs = false
}

abstract class PackContent : DefaultTask() {
    @get:InputFiles @get:PathSensitive(PathSensitivity.NAME_ONLY) abstract val archives: ConfigurableFileCollection
    @get:InputFile @get:PathSensitive(PathSensitivity.NAME_ONLY) abstract val seedDeck: RegularFileProperty
    @get:OutputDirectory abstract val outputDir: DirectoryProperty

    @TaskAction fun pack() {
        val out = outputDir.get().asFile
        out.deleteRecursively()
        out.mkdirs()
        val manifest = StringBuilder()
        for (archive in archives.files.sortedBy { it.name }) {
            val digest = MessageDigest.getInstance("SHA-256")
            val dest = out.resolve(archive.name)
            archive.inputStream().use { input ->
                DigestOutputStream(dest.outputStream(), digest).use { input.copyTo(it, 65536) }
            }
            val id = digest.digest().joinToString("") { "%02x".format(it) }
            manifest.appendLine("${archive.name}=$id")
        }
        out.resolve("content.properties").writeText(manifest.toString())
        val seed = seedDeck.get().asFile
        seed.copyTo(out.resolve("decks-seed/${seed.name}"))
    }
}

val packContent = tasks.register<PackContent>("packContent") {
    archives.from(forgeContent.flatMap { it.archiveFile }, webContent.flatMap { it.archiveFile })
    seedDeck.set(File(repo, "my-decks/example-mutant-menace.txt"))
    outputDir.set(layout.buildDirectory.dir("generated/proliferate-assets"))
}
androidComponents {
    onVariants { it.sources.assets?.addGeneratedSourceDirectory(packContent, PackContent::outputDir) }
}


dependencies {
    implementation(files(layout.buildDirectory.file("bridge/bridge.jar")).builtBy(bridgeJar))
    implementation(files(forgeJar("forge-core"), forgeJar("forge-game"), forgeJar("forge-ai"), forgeJar("forge-gui")))
    // Forge's own dependencies (engine/forge/*/pom.xml), same versions
    implementation("com.google.guava:guava:33.3.1-android")
    implementation("org.apache.commons:commons-lang3:3.18.0")
    implementation("org.apache.commons:commons-text:1.12.0")
    implementation("org.apache.commons:commons-math3:3.6.1")
    implementation("com.apptasticsoftware:rssreader:3.8.2")
    implementation("org.tinylog:slf4j-tinylog:2.7.0")
    implementation("org.tinylog:tinylog-impl:2.7.0")
    implementation("io.sentry:sentry:8.21.1")
    implementation("org.jgrapht:jgrapht-core:1.5.2")
    implementation("xmlpull:xmlpull:1.1.3.4a")
    implementation("com.thoughtworks.xstream:xstream:1.4.21") { exclude(group = "xmlpull") }
    implementation("at.yawk.lz4:lz4-java:1.10.2")
    implementation("com.google.code.gson:gson:2.13.2")
    // Netty: only the modules the bridge uses (HTTP, WebSocket, TLS client), not netty-all with its native transports
    implementation("io.netty:netty-codec-http:4.1.115.Final")
    implementation("io.netty:netty-handler:4.1.115.Final")
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs_nio:2.1.5")
}
