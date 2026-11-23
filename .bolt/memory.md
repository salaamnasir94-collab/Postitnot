# Project memory

## Product intent & audience

- "Digital Rage Room" — a mobile app experience built with Expo that connects to a Vite+React web app hosted on Bolt.
- Deployed web URL: `https://digital-rage-room-ap-24je.bolt.host` (wired into the Expo app as of current turn).
- Target audience: end-users seeking a virtual rage-room / stress-relief experience on mobile.

## Brand personality & voice

- Assistant communication is instructional, step-by-step, and encouraging.
- Assumes non-technical or semi-technical user; explains local setup plainly.

## Visual design & UX direction

- No explicit design direction inferred yet beyond `.bolt/prompt` global preferences.
- Tech stack: Vite + React (web), Expo (mobile); Tailwind CSS, Lucide React icons, `@/` path alias.

## Decisions, constraints & rationale

- Project has two components: (1) Vite+React web app deployed via Bolt, (2) Expo mobile app that fetches from the Bolt-hosted URL.
- Bolt environment cannot run Expo tools or build native apps; Expo/EAS setup happens on the user's local machine.
- Mobile build workflow: download project from Bolt → `npm install` in `expo-app/` → `npm install -g eas-cli` → `eas login` → preview via Expo Go before store submission.
- No additional UI packages beyond built-in template support unless explicitly requested.

## Open questions & assumptions

- Exact feature set and screens of the rage-room app not yet specified.
- Whether the web app is purely a content/data backend for the mobile app or also a standalone product is unconfirmed.
- Visual style, branding, color palette, and UX flows not yet defined.
- Target platforms (iOS, Android, or both) for store submission not confirmed.