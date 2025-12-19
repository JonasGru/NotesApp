// Small color helpers to keep text readable against any category color.
export const getContrastColor = (hex: string) => {
  try {
    const c = hex.replace('#', '');
    const bigint = parseInt(c.length === 3 ? c.split('').map(ch => ch + ch).join('') : c, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    const [rs, gs, bs] = [r, g, b].map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    const lum = 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    return lum > 0.5 ? '#000' : '#fff';
  } catch (e) {
    return '#000';
  }
};

export const getLuminance = (hex: string) => {
  try {
    const c = hex.replace('#', '');
    const full = c.length === 3 ? c.split('').map(ch => ch + ch).join('') : c;
    const bigint = parseInt(full, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    const [rs, gs, bs] = [r, g, b].map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  } catch (e) {
    return 1;
  }
};

export const hexToRgba = (hex: string, alpha = 1) => {
  try {
    const c = hex.replace('#', '');
    const full = c.length === 3 ? c.split('').map(ch => ch + ch).join('') : c;
    const bigint = parseInt(full, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  } catch (e) {
    return `rgba(0,0,0,${alpha})`;
  }
};

export const getBadgeColors = (bgHex: string) => {
  const lum = getLuminance(bgHex);
  if (lum > 0.6) {
    return {
      // For light category colors, use a subtle dark fill instead of leaving the center transparent.
      background: 'rgba(15, 23, 42, 0.18)',
      border: 'rgba(15, 23, 42, 0.32)',
      text: '#0f172a',
    };
  }
  return {
    background: 'rgba(255,255,255,0.65)',
    border: 'rgba(255,255,255,0.45)',
    text: '#111',
  };
};
