// Original pixel mascot for CraveSafar: a little food explorer with a cap
// and backpack, drawn from a pixel grid. No licensed characters — ours alone.
const GRID = [
  '....KKKKKK....',
  '..KKOOOOOOKK..',
  '.KOOOOOOOOOOK.',
  '.KSSSSSSSSSSK.',
  '.KSKSSSSSSKSK.',
  '.KSSSSSSSSSSK.',
  '..KSSMMMMSSK..',
  '...KSSSSSSK...',
  '..KKTTTTTTKK..',
  '.KTTKTTTTKTTK.',
  '.KSKTTTTTTKSK.',
  '.KSKTTGGTTKSK.',
  '..KKTTTTTTKK..',
  '....KPPPPK....',
  '...KPPK.KPPK..',
  '..KBBK...KBBK.',
];

const COLORS: Record<string, string> = {
  K: '#10142e', // outline
  O: '#ff7a1a', // cap orange
  S: '#ffd9b3', // skin
  M: '#b3543f', // smile
  T: '#37e08b', // tee green
  G: '#ffd23f', // stamp badge gold
  P: '#2b3a67', // pants navy
  B: '#ff4d6d', // shoes pink-red
};

export default function Mascot({ size = 56 }: { size?: number }) {
  const cell = 100 / 16;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="CraveSafar pixel mascot"
      style={{ imageRendering: 'pixelated' }}
    >
      {GRID.map((row, y) =>
        row.split('').map((ch, x) =>
          COLORS[ch] ? (
            <rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell + 0.5} height={cell + 0.5} fill={COLORS[ch]} />
          ) : null
        )
      )}
    </svg>
  );
}
