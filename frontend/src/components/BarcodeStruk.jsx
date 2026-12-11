import { useMemo } from 'react';

// Standard Code 39 encoding table (9 elements: bar, space, bar, space, bar, space, bar, space, bar; 'w' = wide, 'n' = narrow)
const CODE39 = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

export default function BarcodeStruk({ value = '', height = 46 }) {
  const cleanValue = String(value || '')
    .toUpperCase()
    .replace(/[^0-9A-Z\-. $/+%]/g, '');

  const { bars, totalWidth } = useMemo(() => {
    const encoded = `*${cleanValue || '0000'}*`;
    const narrow = 1.6;
    const wide = 3.8;
    const gap = 1.6;
    const rects = [];
    let x = 0;

    for (let i = 0; i < encoded.length; i++) {
      const pattern = CODE39[encoded[i]] || CODE39['-'];
      for (let j = 0; j < pattern.length; j++) {
        const w = pattern[j] === 'w' ? wide : narrow;
        if (j % 2 === 0) {
          rects.push({ x, w });
        }
        x += w;
      }
      if (i < encoded.length - 1) {
        x += gap;
      }
    }

    return { bars: rects, totalWidth: x };
  }, [cleanValue]);

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <svg
        viewBox={`0 0 ${totalWidth} ${height}`}
        className="w-full max-w-[230px] h-12"
        role="img"
        aria-label={`Barcode ${cleanValue}`}
      >
        {bars.map((b, idx) => (
          <rect key={idx} x={b.x} y={0} width={b.w} height={height} fill="#151719" rx="0.2" />
        ))}
      </svg>
      <p className="mt-1 font-mono text-[10px] tracking-[0.22em] font-bold text-[#436152]">
        {cleanValue}
      </p>
    </div>
  );
}
