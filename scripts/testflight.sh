#!/bin/zsh
# Build the App Store version and upload it to TestFlight (no registered iPhone needed).
#   ./scripts/testflight.sh
# Bump CURRENT_PROJECT_VERSION in ios/App/App.xcodeproj/project.pbxproj after each upload.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${TMPDIR:-/tmp}/falling-feathers-upload"
rm -rf "$OUT" && mkdir -p "$OUT"
npm run build:ios
# Archive unsigned; the export below signs it with the team's cloud distribution certificate.
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$OUT/FallingFeathers.xcarchive" CODE_SIGNING_ALLOWED=NO archive | tail -1
# Google's ad frameworks arrive signed by Google, and that signature breaks in an unsigned archive;
# remove it so the export signs them along with everything else.
for fw in "$OUT"/FallingFeathers.xcarchive/Products/Applications/App.app/Frameworks/*.framework; do
  codesign --remove-signature "$fw" 2>/dev/null || true
done
xcodebuild -exportArchive -archivePath "$OUT/FallingFeathers.xcarchive" -exportOptionsPlist appstore/UploadOptions.plist \
  -exportPath "$OUT/upload" -allowProvisioningUpdates | tail -2
