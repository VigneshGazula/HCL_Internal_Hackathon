import React, { useCallback, useEffect, useRef, useState } from 'react';
import { formatCardDisplay, formatUsd } from '../lib/validation';
import type { CardTier } from '../types/api';

export interface Card3DProps {
  tier: CardTier | string;
  cardNumber?: string;
  holderName?: string;
  expiry?: string;
  limitUsd?: number | null;
  cvvMasked?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const DEFAULT_RX = 8;
const DEFAULT_RY = -16;

export const Card3D: React.FC<Card3DProps> = ({
  tier,
  cardNumber = '4539 8812 3409 4242',
  holderName = 'ALEXANDER MORGAN',
  expiry = '12/30',
  limitUsd,
  cvvMasked = '••4',
  className = '',
  size = 'lg',
}) => {
  const normalized = tier.toUpperCase();
  const containerRef = useRef<HTMLDivElement>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Physics state stored in refs for 60fps RAF without React re-render overhead per frame
  const rotRef = useRef({ x: DEFAULT_RX, y: DEFAULT_RY });
  const velRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });

  const cardInnerRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  const applyTransform = useCallback((rx: number, ry: number, floatY = 0) => {
    if (cardInnerRef.current) {
      cardInnerRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(${floatY.toFixed(2)}px)`;
    }
    if (glareRef.current) {
      const gx = 50 + Math.sin((ry * Math.PI) / 180) * 45;
      const gy = 50 - Math.sin((rx * Math.PI) / 180) * 45;
      const angle = ((ry % 360) + 360) % 360;
      const isFront = angle < 90 || angle > 270;
      glareRef.current.style.background = `radial-gradient(circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(255,255,255,${isFront ? '0.32' : '0.16'}), transparent 62%)`;
    }
    if (shadowRef.current) {
      const shiftX = -Math.sin((ry * Math.PI) / 180) * 16;
      const scaleX = 0.88 + Math.abs(Math.cos((ry * Math.PI) / 180)) * 0.12;
      shadowRef.current.style.transform = `translateX(${shiftX.toFixed(1)}px) scaleX(${scaleX.toFixed(3)})`;
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const rot = rotRef.current;
      const vel = velRef.current;

      if (!draggingRef.current) {
        if (targetRef.current) {
          rot.x += (targetRef.current.x - rot.x) * 0.14;
          rot.y += (targetRef.current.y - rot.y) * 0.14;
          if (Math.abs(targetRef.current.x - rot.x) < 0.05 && Math.abs(targetRef.current.y - rot.y) < 0.05) {
            rot.x = targetRef.current.x;
            rot.y = targetRef.current.y;
            targetRef.current = null;
          }
        } else {
          rot.x += vel.x;
          rot.y += vel.y;
          vel.x *= 0.94;
          vel.y *= 0.94;
          if (Math.abs(vel.x) < 0.01) vel.x = 0;
          if (Math.abs(vel.y) < 0.01) vel.y = 0;
          // Clamp vertical tilt slightly so card stays comfortable while allowing full 360 horizontal spin
          if (rot.x > 65) rot.x = 65;
          if (rot.x < -65) rot.x = -65;
        }
      }

      const t = (now - start) / 1000;
      const floatY = !reducedMotion && !draggingRef.current ? Math.sin(t * 1.8) * 5 : 0;
      const idleSway = !reducedMotion && !draggingRef.current && vel.y === 0 && !targetRef.current ? Math.sin(t * 0.9) * 2.5 : 0;

      applyTransform(rot.x, rot.y + idleSway, floatY);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyTransform, reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    targetRef.current = null;
    velRef.current = { x: 0, y: 0 };
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    const rotYDelta = dx * 0.55;
    const rotXDelta = -dy * 0.45;
    rotRef.current.y += rotYDelta;
    rotRef.current.x = Math.max(-65, Math.min(65, rotRef.current.x + rotXDelta));
    velRef.current = { x: rotXDelta * 0.65, y: rotYDelta * 0.65 };
    applyTransform(rotRef.current.x, rotRef.current.y, 0);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
  };

  const handleDoubleClick = () => {
    velRef.current = { x: 0, y: 0 };
    targetRef.current = { x: DEFAULT_RX, y: DEFAULT_RY };
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 18;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      targetRef.current = null;
      velRef.current.y = -3.5;
      rotRef.current.y -= step;
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      targetRef.current = null;
      velRef.current.y = 3.5;
      rotRef.current.y += step;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      targetRef.current = null;
      rotRef.current.x = Math.min(65, rotRef.current.x + 12);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      targetRef.current = null;
      rotRef.current.x = Math.max(-65, rotRef.current.x - 12);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      targetRef.current = { x: rotRef.current.x, y: rotRef.current.y + 180 };
    } else if (e.key === 'Home' || e.key === '0') {
      e.preventDefault();
      targetRef.current = { x: DEFAULT_RX, y: DEFAULT_RY };
    }
  };

  const displayNumber = cardNumber.includes('•') ? cardNumber : formatCardDisplay(cardNumber);

  const isGold = normalized === 'GOLD';
  const isPlatinum = normalized === 'PLATINUM';

  const frontBg = isGold
    ? 'bg-gradient-to-br from-[#F7E7A9] via-[#D4AF37] to-[#9E7B1C] text-[#0B1230] border-[#F5E096]/80'
    : isPlatinum
      ? 'bg-gradient-to-br from-[#1C2333] via-[#2F3952] to-[#0E1320] text-slate-100 border-slate-400/40'
      : 'bg-gradient-to-br from-[#4F46E5] via-[#2B44B8] to-[#0B1230] text-white border-indigo-300/40';

  const backBg = isGold
    ? 'bg-gradient-to-br from-[#E2C258] via-[#C69E2D] to-[#8C6C14] text-[#0B1230] border-[#F5E096]/60'
    : isPlatinum
      ? 'bg-gradient-to-br from-[#141A29] via-[#262F45] to-[#0B1230] text-slate-100 border-slate-500/40'
      : 'bg-gradient-to-br from-[#3730A3] via-[#1E2E7A] to-[#0B1230] text-white border-indigo-400/30';

  const edgeColor = isGold ? '#8C6C14' : isPlatinum ? '#2C354D' : '#1E2A6E';

  const sizeClass =
    size === 'sm'
      ? 'w-full max-w-[300px] aspect-[1.586/1]'
      : size === 'md'
        ? 'w-full max-w-[360px] aspect-[1.586/1]'
        : 'w-full max-w-[420px] aspect-[1.586/1]';

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <div
        ref={containerRef}
        role="img"
        tabIndex={0}
        aria-label={`Interactive 3D NovaBank ${normalized} card. Drag with mouse or touch, or use arrow keys to rotate 360 degrees. Double-click to reset.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onKeyDown={handleKeyDown}
        style={{
          perspective: '1200px',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
        className={`cursor-grab active:cursor-grabbing focus:outline-none ${sizeClass}`}
      >
        <div
          ref={cardInnerRef}
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${DEFAULT_RX}deg) rotateY(${DEFAULT_RY}deg)`,
          }}
          className="relative h-full w-full transition-shadow duration-200"
        >
          {/* Card thickness layers */}
          <div
            aria-hidden="true"
            style={{ transform: 'translateZ(-2px)', backgroundColor: edgeColor }}
            className="pointer-events-none absolute inset-0 rounded-[22px]"
          />
          <div
            aria-hidden="true"
            style={{ transform: 'translateZ(-1px)', backgroundColor: edgeColor }}
            className="pointer-events-none absolute inset-0 rounded-[22px]"
          />

          {/* FRONT FACE */}
          <div
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            className={`absolute inset-0 overflow-hidden rounded-[22px] border p-5 sm:p-6 shadow-2xl ${frontBg}`}
          >
            {/* Card-specific code-built background pattern */}
            {!isGold && !isPlatinum && (
              <svg
                aria-hidden="true"
                viewBox="0 0 400 250"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                preserveAspectRatio="none"
              >
                <path d="M0,160 C90,110 180,210 290,145 C345,112 375,130 400,115 L400,250 L0,250 Z" fill="rgba(255,255,255,0.28)" />
                <path d="M0,195 C110,145 210,235 320,175 C360,152 385,162 400,150 L400,250 L0,250 Z" fill="rgba(255,255,255,0.18)" />
              </svg>
            )}
            {isGold && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(115deg, rgba(255,255,255,0.4) 0px, rgba(255,255,255,0.4) 1px, transparent 1px, transparent 4px)',
                }}
              />
            )}
            {isPlatinum && (
              <svg
                aria-hidden="true"
                viewBox="0 0 400 250"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              >
                <defs>
                  <pattern id="plat-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 12 0 L 24 12 L 12 24 L 0 12 Z" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
                  </pattern>
                </defs>
                <rect width="400" height="250" fill="url(#plat-grid)" />
              </svg>
            )}

            {/* Dynamic glare overlay */}
            <div ref={glareRef} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[22px]" />

            <div className="relative z-10 flex h-full flex-col justify-between">
              {/* Top row: Brand + Tier */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      isGold ? 'bg-[#0B1230] text-[#D4AF37]' : 'bg-white/15 text-[#D4AF37]'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M5 17L12 5l7 12H5z" />
                    </svg>
                  </span>
                  <span className="text-sm font-extrabold tracking-wider uppercase">NovaBank</span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.2em] uppercase ${
                    isGold ? 'bg-[#0B1230]/10 text-[#0B1230]' : 'bg-white/15 text-white'
                  }`}
                >
                  {normalized}
                </span>
              </div>

              {/* Chip & Contactless */}
              <div className="flex items-center gap-3">
                {/* EMV Chip */}
                <svg viewBox="0 0 44 32" className="h-8 w-11 rounded-md shadow-sm" aria-hidden="true">
                  <rect width="44" height="32" rx="5" fill={isGold ? '#B89428' : '#E2C66B'} />
                  <path d="M14 0v32M30 0v32M0 11h14M30 11h14M0 21h14M30 21h14M14 16h16" stroke="rgba(11,18,48,0.45)" strokeWidth="1.2" fill="none" />
                </svg>
                {/* Contactless symbol */}
                <svg viewBox="0 0 24 24" className="h-5 w-5 opacity-80" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M6.5 16.5a6.5 6.5 0 0 0 0-9" strokeLinecap="round" />
                  <path d="M10.5 19a10.5 10.5 0 0 0 0-14" strokeLinecap="round" />
                  <path d="M14.5 21.5a14.5 14.5 0 0 0 0-19" strokeLinecap="round" />
                </svg>
              </div>

              {/* Embossed Card Number */}
              <div
                className="font-mono text-base font-bold tracking-[0.16em] sm:text-xl"
                style={{
                  textShadow: isGold ? '0 1px 0 rgba(255,255,255,0.45)' : '0 1px 2px rgba(0,0,0,0.45)',
                }}
              >
                {displayNumber}
              </div>

              {/* Bottom row: Holder + Expiry/Limit */}
              <div className="flex items-end justify-between text-xs">
                <div>
                  <span className="block text-[9px] font-semibold uppercase tracking-widest opacity-70">
                    Card Holder
                  </span>
                  <span className="mt-0.5 block font-bold uppercase tracking-wide">{holderName}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] font-semibold uppercase tracking-widest opacity-70">
                    {limitUsd ? 'Limit' : 'Expires'}
                  </span>
                  <span className="mt-0.5 block font-mono font-bold">
                    {limitUsd ? formatUsd(limitUsd) : expiry}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* BACK FACE (180 deg) */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(3px)',
            }}
            className={`absolute inset-0 overflow-hidden rounded-[22px] border shadow-2xl ${backBg}`}
          >
            {/* Magnetic stripe */}
            <div className="mt-6 h-11 w-full bg-[#090D1A]" />

            <div className="p-5 sm:p-6">
              {/* Signature & CVV strip */}
              <div className="flex items-center gap-3">
                <div className="flex h-9 flex-1 items-center justify-between rounded bg-[#F7F7FB] px-3 text-slate-700">
                  <span className="font-serif text-xs italic tracking-wide opacity-80">{holderName}</span>
                  <span className="text-[9px] uppercase tracking-widest text-slate-400">Authorized</span>
                </div>
                <div className="flex h-9 w-16 flex-col items-center justify-center rounded bg-white text-[#0B1230] shadow-inner">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">CVV</span>
                  <span className="font-mono text-xs font-extrabold">{cvvMasked}</span>
                </div>
              </div>

              <div className="mt-5 flex items-end justify-between text-[10px] opacity-80">
                <p className="max-w-[70%] leading-relaxed">
                  Issued by NovaBank Demo Platform. Protected with AES-256-GCM encryption &amp; instant card freeze controls.
                </p>
                <span className="font-bold uppercase tracking-widest">{normalized}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Soft dynamic floor shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        className="mt-5 h-5 w-4/5 rounded-full bg-navy-950/25 blur-xl dark:bg-black/50"
      />
    </div>
  );
};

export default Card3D;
