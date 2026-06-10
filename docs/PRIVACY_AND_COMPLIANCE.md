# Mevare - Privacy & App Store Compliance Report
**Prepared by: Privacy & Compliance Officer + iOS & App Store Release Engineer**

## Data Collection Summary (for App Store Privacy Labels)

**Data Linked to the User (minimal):**
- None in v1.0 for the core visualization feature.

**Data Not Linked to the User:**
- Approximate location (device only, for distance calculation and map centering). 
  - Purpose: "Product Personalization" + "App Functionality".
  - Not sent to any server unless the user explicitly creates a report (future feature).
- Crash / performance diagnostics (if we add Sentry or Expo Updates in future builds — will be disclosed).

**No data is sold. No advertising. No tracking for advertising purposes. No third-party SDKs that track users (Supabase is the only backend and is used for public workshop data + auth).**

## Location Permission Justifications (in app.json and Info.plist)

- `NSLocationWhenInUseUsageDescription`: Needed to show the user the nearest open talleres and calculate accurate distances on the map. This is core functionality.
- We request it only when the user taps "Mi ubicación". Not on launch.

We deliberately do **not** enable background location in v1 to minimize privacy surface.

## Authentication & Data Minimization

- Supabase Auth (email/password or magic link in v1) is used only for features that require accountability (simulations in demo, future reports and assistance requests).
- Public workshop data (name, address, status, services) is intentionally public — this is the value proposition of the app.

## App Store Review Guidelines Alignment (Key Points)

- 1.1 Safety: No offensive content. Utility app.
- 2.1 Performance: Real-time is efficient (Postgres changes feed). Map uses standard components.
- 4.1 Design: Follows Apple HIG (dark interface common in utility, clear navigation, accessible labels).
- 5.1 Legal: Privacy policy will be required (we will generate a simple one from this doc).
- 5.1.1 / 5.1.2 Data collection: Fully disclosed above.
- No hidden features, no misleading claims.

## Recommendations Before Submission

1. Create a simple Privacy Policy page (host on GitHub Pages or Notion public link) and link it in App Store Connect.
2. In App Store Connect → App Privacy, select the exact labels matching this document.
3. Take high-quality screenshots on iPhone 16 / 15 Pro (light + dark if possible) showing the live map and list.
4. Prepare a short demo video (30-60s) showing a real-time status change (use the simulation tool).
5. TestFlight with at least 5-10 internal + external testers. Include people in Medellín if possible.

## Sign-off

This configuration + the RLS policies + the explicit permission strings make Mevare compliant and respectful of user privacy while delivering the real-time value.

— Privacy & Compliance Officer
— iOS & App Store Release Engineer
