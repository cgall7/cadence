#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
archive="${1:-outputs/Cadence-iPhone.zip}"
archive="$(cd "$(dirname "$archive")" && pwd)/$(basename "$archive")"
xcodebuild -project ios/Cadence.xcodeproj -scheme Cadence -configuration Release \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath outputs/xcode \
  CADENCE_WEB_ARCHIVE="$archive" build
echo "outputs/xcode/Build/Products/Release-iphonesimulator/Cadence.app"
