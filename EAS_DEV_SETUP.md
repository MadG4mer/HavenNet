EAS Dev Client Setup (Future-proof)

This guide prepares and builds a development client (recommended over Expo Go) so the app runs reliably on phones regardless of Expo Go SDK version.

Prerequisites:
- An Expo account (create at https://expo.dev if you don't have one)
- EAS CLI installed (`npm install -g eas-cli`) - already installed in this workspace

Quick commands (run in project root):

# Login to Expo
npx eas login

# Configure credentials and build a development client for Android
npx eas build --profile development --platform android

# OR for iOS (requires Apple account)
npx eas build --profile development --platform ios

Notes:
- The development build will produce an APK (Android) or IPA (iOS). Install the APK on Android device to run the app with matching native dependencies.
- Use `eas build --local` to build locally (experimental) or `--non-interactive` for CI.
- After building, run Metro with:

npx expo start --dev-client

Then scan the QR code using the EAS Dev Client on your phone (or install the built APK manually).

Recommended EAS workflow:
1. Ensure `app.json` contains `runtimeVersion` policy set to `sdkVersion` (done).
2. Use `expo-updates` to push OTA updates to production builds.
3. Tag releases and bump `runtimeVersion` when native changes require it.

If you want, I can:
- Trigger an `eas build` for you (requires Expo login credentials)
- Guide you through installing the produced APK on your phone
