# APK

`PeopleLocator-v1.0.0.apk` — signed debug build, minSdk 24 (Android 7.0+), targetSdk 34.

## What it is

A plain Android WebView wrapper around `index.html` (bundled in the APK as an asset, so it works offline). No tracking, no extra permissions: Internet, location, camera and microphone — the last two only for calls.

## Build notes

The wrapper is two files: `AndroidManifest.xml` and one `MainActivity.java` (WebView + WebChromeClient that grants geolocation/camera/mic prompts when the Android runtime permissions are granted).

Rebuild from any Linux machine with JDK 8+ and Android build-tools 34:

```bash
# layout used for the build
AndroidManifest.xml
java/br/dev/lucasgabriel/peoplelocator/MainActivity.java
res/mipmap-*/ic_launcher.png
assets/www/index.html

aapt2 compile --dir res -o compiled.zip
aapt2 link -o base.apk -I $ANDROID_SDK/platforms/android-34/android.jar \
  --manifest AndroidManifest.xml -A assets compiled.zip
javac --release 8 -classpath $ANDROID_SDK/platforms/android-34/android.jar \
  -d classes java/br/dev/lucasgabriel/peoplelocator/MainActivity.java
d8 --min-api 24 --output dex classes/br/dev/lucasgabriel/peoplelocator/*.class
zip base.apk classes.dex       # add the dex into the APK
zipalign -f 4 base.apk aligned.apk
apksigner sign --ks debug.keystore --out PeopleLocator-v1.0.0.apk aligned.apk
```

## Trust

The APK is signed with a development key generated for this project. You can verify it:

```bash
apksigner verify --print-certs PeopleLocator-v1.0.0.apk
```

If you prefer to trust nothing, build it yourself from `index.html` with the recipe above.
