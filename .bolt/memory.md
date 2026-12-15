# Project memory

## Product intent & audience

- Mobile app "Post It Not" — Expo app whose content/data is served by a Vite+React web app hosted on Bolt (`https://digital-rage-room-ap-24je.bolt.host`); that URL also hosts the privacy policy (`/privacy.html`).
- Target audience: general consumers; app is not directed at children (per content-rating questionnaires).
- Current goal: publish to Google Play (iOS steps previously covered; both platforms targeted).

## Brand personality & voice

- Assistant communicates step-by-step, plainly, assuming a non-technical/semi-technical user; encourages pasting confusing prompts from EAS/Play Console for help.

## Visual design & UX direction

- Android app has an Android package name, dark theme, and app icon already configured.
- Tech stack: Vite + React (web), Expo (mobile); Tailwind CSS, Lucide React icons, `@/` path alias.

## Decisions, constraints & rationale

- Two components: (1) Vite+React web app on Bolt (content/backend + privacy policy), (2) Expo mobile app.
- Bolt cannot run Expo tools/native builds; Expo/EAS work happens on the user's machine (`expo-app/` folder).
- Android release path: `eas build --platform android --profile production` (auto-generated keystore accepted), upload `.aab` via Play Console drag-and-drop (preferred over `eas submit`, which requires a Google Cloud service-account key).
- Google Play: user advised on $25 one-time developer account; personal accounts require a closed test with 20 testers for 14 days before production; business accounts can go straight to production. App registered as App / Free / English.
- Data safety declaration: app collects anonymous device IDs, usage analytics, and purchase records; data not shared with third parties.
- Same privacy policy URL reused for Apple and Google submissions.
- No additional UI packages beyond template defaults unless requested.

## Open questions & assumptions

- Closed-test route assumed (likely a personal Play account); business-account status unconfirmed.
- Whether `eas submit` will be adopted later instead of manual `.aab` upload is undecided.
- Full feature set/screens of the app still not specified; visual style/branding beyond dark theme remains undefined.