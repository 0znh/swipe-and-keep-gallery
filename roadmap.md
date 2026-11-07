# Personal gallery
- [x] Replace demo with local photo/video selection and playback.
- [x] Save media and sorting actions on this device; preserve filters, undo and trash.
- [x] Verify personal-media flow, reload and deletion boundaries in the browser. Physical iOS/Android testing is not available here.
- [x] Apply required package security update.

# Android original gallery
- [x] Add permission-based Android photo/video access and local native references.
- [x] Implement Android system-confirmed original deletion; retain refused, failed or unverified items.
- [x] Test deletion safety (15 tests), simulated Android bridge and browser fallback; document device verification.
- [ ] Validate native compilation and actual permission/deletion dialogs on Android — requires Android Studio, SDK/JDK and a device outside this environment.

# Media display and settings
- [x] Show media date and size; show Supprimer/Garder stickers while swiping.
- [x] Add settings with light/dark mode and the user's PayPal support link; verify persistence and mobile layout.

# APK preparation
- [x] Enlarge the PayPal QR code and verify it on a phone-sized screen (256px, loaded, no overflow).
- [x] Provide a Windows preparation command and package the QR code into Android assets (download and PNG validation tested).
- [x] Verify gallery safety tests (15 passing) and document APK compilation and remaining device checks.
- [x] Tablet layout, reduced-motion support, new app icon, back button closes windows.
- [x] Reserve bottom system-navigation space and consume Android Back without leaving the main screen.
- [x] Slow normal swipe animations while preserving rapid mode, and place Rapide first in the filter bar.
