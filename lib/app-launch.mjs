export const APP_LAUNCH_DURATION_MS = 1250;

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
