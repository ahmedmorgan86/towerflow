# Keep rules are prepared for a future R8 release build. Minification is currently
# disabled in build.gradle.kts (isMinifyEnabled = false), so these are inert today.

# App entry points and model classes used through reflection / JSON.
-keep class com.ad.towerflow.** { *; }

# Media3 ExoPlayer is loaded through reflection-friendly factory paths.
-keep class androidx.media3.** { *; }
-dontwarn androidx.media3.**

# Firebase Messaging service and callbacks must survive optimization.
-keep class com.google.firebase.messaging.** { *; }
-keep class * extends com.google.firebase.messaging.FirebaseMessagingService { *; }

# org.json is part of the platform but keep its members explicit for safety.
-keep class org.json.** { *; }

-keepattributes *Annotation*, Signature, Exceptions
