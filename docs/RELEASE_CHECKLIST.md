# Mevare iOS App Store Release Checklist
**Owner: iOS & App Store Release Engineer + Senior Technical Lead**

## Pre-Build
- [ ] All agents have signed off (Security, QA, Privacy, Real-time, DB, etc.)
- [ ] .env is **not** committed (only .env.example)
- [ ] Latest schema + RLS + seed executed in production Supabase project
- [ ] Realtime enabled on `workshops` table in Supabase
- [ ] EAS CLI logged in and project linked (`eas init` if needed)
- [ ] Update `app.json`:
  - `bundleIdentifier`: com.mevare.app (or your final ID)
  - `version` and `buildNumber`
  - `extra.eas.projectId` from `eas build` first run or dashboard
- [ ] Update `eas.json` submit section with real Apple IDs / Team ID / App ID

## Build & Test
- [ ] `eas build --platform ios --profile preview` (internal distribution)
- [ ] Install on physical device (not just simulator)
- [ ] Full smoke test of real-time (use simulation tool + another device)
- [ ] Location permission flow tested
- [ ] Call / WhatsApp / Maps deep links tested
- [ ] Dark mode + accessibility (VoiceOver labels on key elements)
- [ ] No crashes on cold start / background / foreground

## App Store Connect
- [ ] Create new app record with correct bundle ID
- [ ] Upload screenshots (6.7", 6.5", 5.5" at minimum)
- [ ] Write compelling description focused on "tiempo real" + Robledo/Medellín
- [ ] Keywords: talleres motos, asistencia vial, medellin, robledo, moto
- [ ] Privacy policy URL (public link)
- [ ] App Privacy section completed per PRIVACY_AND_COMPLIANCE.md
- [ ] Category: Navigation or Utilities
- [ ] Age rating: 4+ (no objectionable content)

## Submission
- [ ] `eas submit --platform ios --profile production`
- [ ] Or manual upload via Transporter / Xcode if preferred
- [ ] In App Store Connect: Submit for Review
- [ ] Monitor for 24-48h (usually faster for simple utility apps)

## Post-Launch
- [ ] Monitor Supabase logs and realtime connections
- [ ] Watch for crash reports (add Sentry in next build)
- [ ] Respond to any App Store reviewer questions within hours

**Target: First production build + TestFlight within hours of final code freeze. App Store review in 1-7 days for this class of app.**
