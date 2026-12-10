// Wazo — platform helpers for the "add to home screen" tip. Pure (inputs injected).

/**
 * @param {string} ua navigator.userAgent
 * @param {{ maxTouchPoints?: number, platform?: string }} [nav]
 * @returns {'ios'|'android'|'other'}
 */
export function detectPlatform(ua = '', { maxTouchPoints = 0, platform = '' } = {}) {
  if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
  // iPadOS 13+ presents itself as a Mac with a touch screen.
  if (platform === 'MacIntel' && maxTouchPoints > 1) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

/** Is the page running as an installed app (home screen)? */
export function isStandalone(win = globalThis) {
  try {
    if (win.matchMedia && win.matchMedia('(display-mode: standalone)').matches) return true;
    return !!(win.navigator && win.navigator.standalone === true);
  } catch {
    return false;
  }
}

/** Text key of the home screen tip for a platform. */
export function homeTipKey(platform, standalone) {
  if (standalone) return 'options.homeTipInstalled';
  if (platform === 'ios') return 'options.homeTipIos';
  if (platform === 'android') return 'options.homeTipAndroid';
  return 'options.homeTip';
}
