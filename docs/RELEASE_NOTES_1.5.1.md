# EatMate 1.5.1 update

## Fixes
- Synchronize the active GitHub Actions workflow with the complete CI release pipeline.
- Require the permanent Android signing keystore before publishing APKs.
- Automatically publish Client and Admin release URLs and SHA-256 hashes to Supabase when the service-role secret is configured.
- Clarify Android APK download/install guidance, including the one-time signature-conflict recovery.
- Apply responsive spacing, focus-visible states, reduced-motion support, and consistent card/navigation polish.

## Important Android installation note
Android only permits an in-place APK update when the signing certificate and application ID match the installed app. If the currently installed app was signed with a different key, uninstall it once and install the new APK. Online account and order data remain on Supabase; local-only app settings may not.
