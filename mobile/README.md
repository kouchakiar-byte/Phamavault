# PharmaVault mobile (Phase 1)

Expo app for Android and iOS. It reuses the site calculators offline and the same accounts,
subscriptions and PharmaVault AI backend as [pharmavault.ir](https://pharmavault.ir).

Persian (RTL) is the default. English is available from Profile.

## Run

```bash
cd mobile
npm install
npx expo start
```

- Web preview: `npx expo start --web`
- Point the app at a local site: `EXPO_PUBLIC_API_URL=http://localhost:3000 npx expo start`

The website must be deployed with the `/api/mobile/*` routes and Bearer support on `/api/ai/*`
before sign-in and chat work against production.

## Preview screenshots

With Expo web:

- `/?screen=onboarding` role selection
- `/?screen=home&role=pharmacy`
- `/?screen=supplements&q=وارفارین`
- `/?screen=home&role=industry`
- `/?screen=sections`
- `/?screen=tools`
- `/?screen=calc&key=osm`
- `/?screen=ai`
- `/?screen=home&lang=en`

## Android build

A store APK needs the Android SDK, or an Expo EAS account:

```bash
cd mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

A debug APK can be built with `./gradlew assembleDebug`. The Phase 1 preview APK in this environment is debug-signed and is only for testing.
A release build (`assembleRelease`) currently fails R8 minify because of `expo-av`; use a debug APK or EAS until that is fixed.

EAS (needs an Expo account):

```bash
npx eas-cli build --platform android --profile preview
```

## Distribution

- **Android:** Cafe Bazaar, Myket and Google Play. Cafe Bazaar and Myket accept an APK or AAB
  from the developer console. Google Play needs a Play Console account and an AAB.
- **iOS:** Apple Developer Program enrolment and App Store Connect are restricted for accounts
  based in Iran. Practical options:
  1. Publish through a company or partner with a non-Iran Apple Developer account, with the
     owner’s written agreement.
  2. Distribute a TestFlight or Ad Hoc build to a named device list, still requiring an eligible
     Apple Developer account.
  3. Keep iOS as a home-screen web app (`pharmavault.ir`) until an eligible Apple account exists.
  4. Sideloading an IPA is not a public store path and is not recommended.

The existing `android/` folder is the earlier WebView wrapper. The Cafe Bazaar release of this
Expo app uses the store package `ir.pharmavault.app`. The store build blocks
`SYSTEM_ALERT_WINDOW`, biometric permissions, and legacy external-storage permissions. Voice
questions still use `RECORD_AUDIO`. Attachments use the system document picker.

## Content sync and OTA

Nav, news, calculator definitions and pharmacy data are fetched from `/api/mobile/v1/content` and cached.
The packaged copy is the offline fallback. See `docs/mobile-api.md`.

JavaScript and UI updates use `expo-updates` with runtime version policy `appVersion`.
EAS Update is optional. The practical path for this site is the self-hosted Liara endpoint
`https://pharmavault.ir/api/mobile/updates`, because an Expo account is not required and the update
is served from the same host as the website. Native changes still need a store release.

## Phase 1 scope

Bottom tabs, onboarding and role, email/mobile sign-in, 57 offline calculators, drug and supplement
interaction checkers, PharmaVault AI text chat, voice input through `/api/ai/transcribe`, and news.
