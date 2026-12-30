#!/usr/bin/env bash
# Creates and configures the Xcode project (macOS only). Run after build:native.
set -euo pipefail
[ -d ios ] && exit 0
npx cap add ios
P=ios/App/App/Info.plist
/usr/libexec/PlistBuddy -c "Add :NSPhotoLibraryUsageDescription string 'SwipePhoto affiche vos photos et vidéos pour les trier, et supprime celles que vous confirmez.'" "$P"
/usr/libexec/PlistBuddy -c "Add :PHPhotoLibraryPreventAutomaticLimitedAccessAlert bool true" "$P"
S=ios/App/App/Base.lproj/Main.storyboard
sed -i '' 's/customClass="CAPBridgeViewController" customModule="Capacitor"/customClass="SwipeViewController"/' "$S"
grep -q SwipeViewController "$S"
