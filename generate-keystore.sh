#!/usr/bin/env bash
# Run ONCE on your PC. Keep eatmate-release.jks safe forever; losing it = users must uninstall again.
set -e
keytool -genkeypair -v -keystore eatmate-release.jks -alias eatmate \
  -keyalg RSA -keysize 2048 -validity 10000
echo; echo "Base64 for GitHub secret ANDROID_KEYSTORE_BASE64:"
base64 -w0 eatmate-release.jks 2>/dev/null || base64 eatmate-release.jks
