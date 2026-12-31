import config from '@/tailwind.config';

const { colors } = config.theme.extend;

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('Light palette', () => {
  const pairs = ['ink', 'body', 'muted'].flatMap((text) =>
    ['page', 'tile', 'sunken'].map((surface) => [text, surface]),
  );
  it.each(pairs)('%s text is readable on %s (4.5:1)', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(4.5);
  });

  it.each([['ink', 'meadow'], ['ink', 'sky'], ['ink', 'dusk'], ['tile', 'forest']])('%s text is readable on %s', (text, surface) => {
    expect(contrast(colors[text], colors[surface])).toBeGreaterThanOrEqual(4.5);
  });
});
