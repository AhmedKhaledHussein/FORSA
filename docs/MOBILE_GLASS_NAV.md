# FORSA Mobile Glass Navigation

The customer-facing mobile dock uses a web-native, iOS-inspired floating glass treatment.
It is implemented with CSS backdrop-filter, layered translucent gradients and a measured shared active indicator animated with a spring-like cubic-bezier curve. No native iOS SwiftUI APIs are called from the Next.js PWA.

## Behavior
- Five destinations remain in the existing order: Home, Explore, For you, Saved, Profile.
- Arabic follows RTL layout and English follows LTR layout.
- Labels are visually hidden but remain available through button accessible names and screen-reader text.
- The active capsule is positioned from the active button's measured bounds and remeasured on resize/orientation changes.
- Existing route handlers, sign-in gates, install prompt/banner, admin suppression and keyboard suppression are preserved.
- The dock reserves its measured height and respects iOS safe-area insets.

## Progressive enhancement
- Safari/WebKit and other supporting browsers use backdrop blur and saturation.
- Browsers without backdrop-filter receive a more opaque fallback surface.
- Reduced transparency uses an opaque surface; reduced motion disables the spring transition.
- This is a high-fidelity web implementation, not Apple's native Liquid Glass renderer. Native SwiftUI glassEffect requires a SwiftUI iOS app.
