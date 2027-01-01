import type { CSSProperties } from 'react';

const clouds = [
  { top: '6%', width: 260, anim: 'animate-drift-slow', delay: '-20s', x: '8vw', opacity: 0.9 },
  { top: '24%', width: 160, anim: 'animate-drift-medium', delay: '-55s', x: '62vw', opacity: 0.7 },
  { top: '48%', width: 320, anim: 'animate-drift-slow', delay: '-75s', x: '30vw', opacity: 0.6 },
  { top: '68%', width: 190, anim: 'animate-drift-fast', delay: '-15s', x: '74vw', opacity: 0.8 },
  { top: '84%', width: 280, anim: 'animate-drift-medium', delay: '-35s', x: '15vw', opacity: 0.9 },
];

export default function CloudBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-sky-gradient">
      <div className="blueprint absolute inset-0 bg-blueprint" />
      {clouds.map((c) => (
        <svg
          key={c.top}
          viewBox="0 0 200 100"
          width={c.width}
          className={`cloud absolute left-0 fill-white ${c.anim}`}
          style={{ top: c.top, animationDelay: c.delay, opacity: c.opacity, '--x': c.x } as CSSProperties}
        >
          <path d="M40 85a32 32 0 0 1-2-64 45 45 0 0 1 80 2 30 30 0 0 1 46 22 20 20 0 0 1-4 40z" />
        </svg>
      ))}
    </div>
  );
}
