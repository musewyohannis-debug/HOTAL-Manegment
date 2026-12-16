import { motion, useReducedMotion, type MotionValue } from 'motion/react';
import { ResolvedImage } from './ResolvedImage';

export interface WelcomeBackgroundProps {
  backgroundUrl: string;
  parallaxX: MotionValue<number>;
  parallaxY: MotionValue<number>;
}

interface FloatingMotif {
  id: string;
  x: string;
  y: string;
  size: number;
  duration: number;
  delay: number;
  driftY: number;
  driftX: number;
  rotateFrom: number;
  rotateTo: number;
  kind: 'grain' | 'bean' | 'citrus' | 'leaf' | 'anise' | 'cloche';
}

const FLOATING_MOTIFS: readonly FloatingMotif[] = [
  {
    id: 'm1',
    x: '8%',
    y: '18%',
    size: 46,
    duration: 13,
    delay: 0,
    driftY: -16,
    driftX: 8,
    rotateFrom: -8,
    rotateTo: 10,
    kind: 'grain',
  },
  {
    id: 'm2',
    x: '84%',
    y: '20%',
    size: 40,
    duration: 15,
    delay: 0.6,
    driftY: 14,
    driftX: -10,
    rotateFrom: 12,
    rotateTo: -8,
    kind: 'leaf',
  },
  {
    id: 'm3',
    x: '14%',
    y: '74%',
    size: 38,
    duration: 14,
    delay: 1.1,
    driftY: -12,
    driftX: 12,
    rotateFrom: 0,
    rotateTo: 24,
    kind: 'citrus',
  },
  {
    id: 'm4',
    x: '88%',
    y: '72%',
    size: 44,
    duration: 16,
    delay: 0.4,
    driftY: -18,
    driftX: -8,
    rotateFrom: -12,
    rotateTo: 14,
    kind: 'anise',
  },
  {
    id: 'm5',
    x: '24%',
    y: '42%',
    size: 32,
    duration: 12,
    delay: 1.5,
    driftY: 12,
    driftX: 6,
    rotateFrom: -14,
    rotateTo: 12,
    kind: 'bean',
  },
  {
    id: 'm6',
    x: '75%',
    y: '48%',
    size: 42,
    duration: 17,
    delay: 0.9,
    driftY: -14,
    driftX: -6,
    rotateFrom: -5,
    rotateTo: 7,
    kind: 'cloche',
  },
];

function CulinaryMotifSvg({ kind, size }: { kind: FloatingMotif['kind']; size: number }) {
  const shared = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (kind) {
    case 'grain':
      return (
        <svg {...shared}>
          <path d="M24 40V10" />
          <path d="M24 14c-5-2-8-6-7-10 4 1 7 5 7 10Z" />
          <path d="M24 22c-6-2-9-5-8-9 5 1 8 4 8 9Z" />
          <path d="M24 22c6-2 9-5 8-9-5 1-8 4-8 9Z" />
          <path d="M24 30c-6-2-9-5-8-9 5 1 8 4 8 9Z" />
          <path d="M24 30c6-2 9-5 8-9-5 1-8 4-8 9Z" />
        </svg>
      );
    case 'bean':
      return (
        <svg {...shared}>
          <ellipse cx="24" cy="24" rx="11" ry="16" transform="rotate(-20 24 24)" />
          <path d="M20 10c4 8 2 18 8 28" />
        </svg>
      );
    case 'citrus':
      return (
        <svg {...shared}>
          <circle cx="24" cy="24" r="16" />
          <circle cx="24" cy="24" r="12" />
          <path d="M24 12v24M12 24h24M15.5 15.5l17 17M32.5 15.5l-17 17" />
        </svg>
      );
    case 'leaf':
      return (
        <svg {...shared}>
          <path d="M12 36C12 20 22 10 38 10c0 16-10 26-26 26Z" />
          <path d="M12 36L30 18" />
        </svg>
      );
    case 'anise':
      return (
        <svg {...shared}>
          <path d="M24 8v32M10 16l28 16M38 16L10 32" />
          <circle cx="24" cy="24" r="4" />
        </svg>
      );
    case 'cloche':
      return (
        <svg {...shared}>
          <path d="M10 30a14 14 0 0 1 28 0" />
          <path d="M7 30h34M24 16v-3" />
          <circle cx="24" cy="12" r="2" />
        </svg>
      );
  }
}

export function WelcomeBackground({
  backgroundUrl,
  parallaxX,
  parallaxY,
}: WelcomeBackgroundProps) {
  const prefersReducedMotion = useReducedMotion();
  const hasImage = Boolean(backgroundUrl && backgroundUrl.trim().length > 0);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {hasImage ? (
        <motion.div
          className="absolute -inset-6"
          style={
            prefersReducedMotion
              ? undefined
              : { x: parallaxX, y: parallaxY }
          }
        >
          <ResolvedImage
            src={backgroundUrl}
            alt=""
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[var(--bg-canvas)]/78 backdrop-blur-[2px] dark:bg-[var(--bg-canvas)]/82" />
          <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-canvas)]/70 via-transparent to-[var(--bg-canvas)]/90" />
        </motion.div>
      ) : (
        <div className="absolute inset-0 bg-[var(--bg-canvas)]">
          {/* Designed animated warm hospitality gradient fields */}
          <motion.div
            className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full opacity-45 blur-3xl sm:h-[560px] sm:w-[560px]"
            style={{
              background:
                'radial-gradient(circle, var(--accent-soft) 0%, transparent 70%)',
              x: prefersReducedMotion ? 0 : parallaxX,
              y: prefersReducedMotion ? 0 : parallaxY,
            }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: [1, 1.12, 1],
                    opacity: [0.38, 0.58, 0.38],
                  }
            }
            transition={{
              duration: 11,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.div
            className="absolute -right-28 -bottom-32 h-[440px] w-[440px] rounded-full opacity-40 blur-3xl sm:h-[600px] sm:w-[600px]"
            style={{
              background:
                'radial-gradient(circle, var(--accent-soft) 0%, transparent 72%)',
            }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: [1.08, 0.96, 1.08],
                    opacity: [0.32, 0.52, 0.32],
                  }
            }
            transition={{
              duration: 13,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                'radial-gradient(ellipse at 50% 35%, var(--accent-soft) 0%, transparent 62%)',
            }}
          />
        </div>
      )}

      {/* Floating food-themed decorative SVG particles */}
      <motion.div
        className="absolute inset-0"
        style={
          prefersReducedMotion
            ? undefined
            : { x: parallaxX, y: parallaxY }
        }
      >
        {FLOATING_MOTIFS.map((motif) => (
          <motion.div
            key={motif.id}
            className="absolute text-[var(--accent-primary)] opacity-[0.13] dark:opacity-[0.16]"
            style={{ left: motif.x, top: motif.y }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [0, motif.driftY, 0],
                    x: [0, motif.driftX, 0],
                    rotate: [motif.rotateFrom, motif.rotateTo, motif.rotateFrom],
                  }
            }
            transition={{
              duration: motif.duration,
              delay: motif.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <CulinaryMotifSvg kind={motif.kind} size={motif.size} />
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
