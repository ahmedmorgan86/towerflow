import java.util.Properties
plugins { id("com.google.gms.google-services"); id("com.android.application"); id("org.jetbrains.kotlin.android") }
val signingProps = Properties().apply { val source = rootProject.file("signing.properties"); if (source.exists()) source.inputStream().use { load(it) } }
android {
    namespace = "com.ad.towerflow"
    compileSdk = 35
    defaultConfig { applicationId = "com.ad.towerflow"; minSdk = 26; targetSdk = 35; versionCode = 27; versionName = "0.10.0" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
        signingConfigs {
        create("production") {
            val ks = if (signingProps.isNotEmpty() && signingProps.getProperty("storeFile") != null) file(signingProps.getProperty("storeFile")) else rootProject.file("towerflow-release.jks")
            if (ks.exists()) {
                storeFile = ks
                storePassword = signingProps.getProperty("storePassword")
                keyAlias = signingProps.getProperty("keyAlias", "towerflow")
                keyPassword = signingProps.getProperty("keyPassword")
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
                enableV4Signing = true
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            // Rules are ready for a future R8 build; minification stays disabled today.
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            isDebuggable = false
            signingConfig = signingConfigs.getByName("production")
        }
    }
}

dependencies { implementation(platform("com.google.firebase:firebase-bom:35.1.0")); implementation("com.google.firebase:firebase-messaging") }

 dependencies { implementation("androidx.media3:media3-exoplayer-hls:1.8.0"); implementation("androidx.media3:media3-ui:1.8.0"); implementation("androidx.security:security-crypto:1.1.0") }
