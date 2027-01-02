#!/usr/bin/env bash
# Creates and configures the Xcode project (macOS only). Run after build:native.
set -euo pipefail
[ -d ios ] && exit 0
npx cap add ios
P=ios/App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSPhotoLibraryUsageDescription string 'SwipePhoto affiche vos photos et vidéos pour les trier, et supprime celles que vous confirmez.'" "$P"
# The video picker of the MP3 converter can offer to record: iOS kills the app without these texts.
/usr/libexec/PlistBuddy -c "Add :NSCameraUsageDescription string 'Pour filmer une vidéo à convertir.'" "$P"
/usr/libexec/PlistBuddy -c "Add :NSMicrophoneUsageDescription string 'Pour enregistrer le son de la vidéo filmée.'" "$P"
/usr/libexec/PlistBuddy -c "Add :PHPhotoLibraryPreventAutomaticLimitedAccessAlert bool true" "$P"

# AltStore reads the version from the app: keep it equal to src/lib/version.ts.
V=$(sed -n 's/.*APP_VERSION = "\([^"]*\)".*/\1/p' src/lib/version.ts)
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $V" "$P"

# Replace Capacitor's default icon with the SwipePhoto one.
I=ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png
[ -f "$I" ] || { echo "App icon not found: $I"; exit 1; }
cp resources/icon-ios.png "$I"
