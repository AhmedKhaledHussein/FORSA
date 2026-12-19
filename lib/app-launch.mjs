// Must cover the whole sequence in app-launch.css: the exit ends at 2300ms.
export const APP_LAUNCH_DURATION_MS = 2350;

export function isMobileStandaloneEnvironment({
  displayModeStandalone = false,
  iosStandalone = false,
  userAgent = '',
  platform = '',
  maxTouchPoints = 0,
} = {}) {
  const mobile =
    /android|iphone|ipad|ipod/i.test(userAgent) ||
    (platform === 'MacIntel' && maxTouchPoints > 1);

  return mobile && (displayModeStandalone || iosStandalone);
}
