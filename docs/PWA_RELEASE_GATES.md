# PWA implementation gates
Audit at 591dc2d46c855e788793b2571671c7167e0e10c2: no PWA manifest, worker or notification tables; existing deadline list, client auth and role checks. Existing public and workspace shell retained.
- PWA: stable root identity, install event, manual iOS instructions, safe-area dock, offline fallback, explicit update, theme-aware favicon, generated official SVG raster icons (build time).
- Home-screen icon is OS/browser-managed; no guarantee of changes after install. Manifest uses dark default icons to keep identity stable. Native installation and real-device testing are pending.
- No personalized data, auth responses, CV, API or HTML stored in service worker Cache Storage. Offline page does not show stale opportunities.
- No fabricated screenshots in manifest. Real screenshots, Lighthouse and device checks are release gates.
- Existing Vercel deployment protection must remain unchanged. Use actual production origin with approved access; installing preview origins creates separate apps.
- Push service worker displays the authored localized notification title and body on device banners; the lock-screen content may be visible to bystanders, so avoid sensitive details. Live delivery still requires secure backend configuration, explicit consent/subscriptions and real-device verification.
