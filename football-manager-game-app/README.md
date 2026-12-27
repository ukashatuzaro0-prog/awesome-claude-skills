# Touchline for phones

The invented-names game as an Android and iPhone app, made with [Capacitor 8](https://capacitorjs.com). The game's code is not here: `npm run sync` copies it from `../football-manager-game-invented`, so change the game first, run its build tools, then build the app again.

- `app/native.js`: saves to the phone's own storage and handles Android's Back button.
- `tools/build_www.py`: makes the pages the app shows. `tools/build_art.py` draws the icons.
- `store/`: text for the store pages and a draft privacy policy.

## Build

Needs Node 22 or later and Python 3. Run `npm ci` once.

**Android** (needs Java 21 and the Android SDK, or Android Studio)

- `npm run android:test` makes a copy to try: `android/app/build/outputs/apk/debug/app-debug.apk`. It installs beside the store version, not over it.
- `npm run android:store` makes the file for Google Play: `android/app/build/outputs/bundle/release/app-release.aab`. It must be signed. Make a key once, and keep the file and its password backed up and private:

      keytool -genkeypair -v -keystore android/upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000

  Then write `android/keystore.properties` (git ignores both files):

      storeFile=upload.keystore
      storePassword=...
      keyAlias=upload
      keyPassword=...

**iPhone** (needs a Mac with Xcode and an Apple developer account)

- `npm run sync`, open `ios/App/App.xcodeproj`, choose your team under Signing, then run it on a phone or use Product > Archive for the App Store.

## Before the first upload

- **App ID**: `app.touchlinemanager.game` is a placeholder. It can never change after the first upload. It is in `capacitor.config.json`, `android/app/build.gradle`, `android/app/src/main/res/values/strings.xml`, the `MainActivity.java` folder and the Xcode project.
- **Name**: check that "Touchline" and the club names are free to use.
- **Privacy policy**: fill in the contact details in `store/privacy-policy.md` and put it on a web page.
- **Each new version**: raise `versionCode` and `versionName` in `android/app/build.gradle`, and the version and build in Xcode.
