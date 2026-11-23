# Post It Not — App Store & Google Play Wrapper

This folder contains a lightweight Expo (React Native) app that wraps your published Bolt website so it can be submitted to the Apple App Store and Google Play Store.

## How it works

The app opens your live website inside a native full-screen WebView. Users install it like any other app — it gets a home-screen icon, runs full-screen, and has no browser chrome. When you update your website on Bolt, the app automatically shows the latest version the next time it's opened.

## Before you start

You need:

1. **Your published Bolt site URL** — In Bolt, click the **Publish** button (top-right), then copy your site URL (looks like `https://your-site.bolt.host`).
2. **An Expo account** — free at [expo.dev](https://expo.dev).
3. **An Apple Developer account** — $99/year at [developer.apple.com](https://developer.apple.com/account/). Required for the App Store.
4. **A Google Play Developer account** — $25 one-time at [play.google.com/apps/publish/signup/](https://play.google.com/apps/publish/signup/). Required for Google Play.
5. **Node.js LTS** and **Git** installed on your computer.
6. **Download this project** from Bolt (there's a download option in the project menu).

## Step 1 — Paste your website URL

Open `App.tsx` in this folder and find this line near the top:

```
const APP_URL = "https://YOUR-SITE.bolt.host";
```

Replace `https://YOUR-SITE.bolt.host` with your actual published Bolt site URL. Do not include a trailing slash.

## Step 2 — Install the tools on your computer

Download this project from Bolt, unzip it, and open a terminal in the `expo-app` folder. Then run:

```bash
npm install
npm install -g eas-cli
eas login
```

Log in with your Expo account when prompted.

## Step 3 — Verify the setup

```bash
npx expo-doctor
```

This checks that everything is configured correctly. Fix anything it flags.

## Step 4 — Test on your phone with Expo Go

1. Install the **Expo Go** app on your phone (from the App Store or Google Play).
2. In your terminal, run:
   ```bash
   npx expo start
   ```
3. Scan the QR code with your phone's camera (iOS) or the Expo Go app (Android).
4. Your app should open and show your website inside the native shell.

Make sure everything looks right before moving on.

## Step 5 — Build for the App Store (iOS)

```bash
eas build --platform ios --auto-submit
```

EAS will:
- Build your app for iPhone
- Create an app listing in your Apple Developer account
- Set up a TestFlight testing group
- Submit your build for internal testing

You'll get an email invitation to test via TestFlight. Once you're happy with it:

1. Go to [App Store Connect](https://appstoreconnect.apple.com/).
2. Fill in your app's details (description, screenshots, pricing).
3. Submit for App Store review.
4. Once Apple approves it, your app goes live on the App Store.

## Step 6 — Build for Google Play (Android)

```bash
eas build --platform android
```

When the build finishes, download the `.aab` file from the link in your terminal. Then:

1. Go to the [Google Play Console](https://play.google.com/console/).
2. Click **Create app** and fill in the basics.
3. Go to **Testing > Internal testing**, create a release, and upload your `.aab`.
4. Add email addresses of people you want to test.
5. Share the testing link with your testers.

When ready for the public:

1. In Google Play Console, go to **Production**.
2. Create a release and upload your build.
3. Fill in your store listing details (description, screenshots, pricing).
4. Submit for review.
5. Once Google approves it, your app goes live on Google Play.

## Updating your app later

When you change your website on Bolt, the app automatically shows the new version — no rebuild needed for content changes.

If you need to update the app itself (new icon, new URL, native changes):

```bash
eas build --platform ios --auto-submit
eas build --platform android
```

Then resubmit through the respective consoles.

## Store listing tips

- **App name:** Post It Not
- **Category:** Entertainment (or Games)
- **Description:** The digital rage room that protects you from regretful posts. Vent first, decide later.
- **Screenshots:** Take screenshots of your app running in Expo Go on a phone — the stores require device-sized screenshots.
- **Privacy policy URL:** You'll need a privacy policy page. You can add one to your Bolt website and link to it.

## App Store notes

- Apple requires that WebView-based apps provide genuine native functionality beyond just wrapping a website. Your app's screen-capture protection, audio, and full-screen experience help meet this bar. If Apple questions it, emphasize the native features (home-screen install, full-screen immersive mode, no browser chrome).
- Apple takes a 30% cut of digital purchases made inside the app (15% for small businesses). Your current Stripe checkout redirects to a browser — Apple may flag this. If you sell digital goods inside the app, you may eventually need to switch to Apple's in-app purchase system.

## Google Play notes

- Google is generally more lenient with WebView apps but still requires a privacy policy and basic store listing assets.
- Google also takes 15–30% of digital purchases. The same note about in-app purchases applies.

## Troubleshooting

- **Build fails:** Check that your Apple/Google developer certificates are set up. EAS can guide you through certificate setup.
- **App shows a blank screen:** Double-check that you pasted your correct published Bolt URL into `App.tsx`, and that your site is actually published and reachable.
- **Expo login fails in Bolt:** Run `eas login` on your own computer after downloading the project, not in the Bolt terminal.
