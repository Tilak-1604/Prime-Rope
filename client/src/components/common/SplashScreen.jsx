import { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { cn } from '@/lib/utils';

export function SplashScreen({
  businessName = 'Prime Rope',
  durationMs = 2500,
}) {
  const [phase, setPhase] = useState('visible'); // 'visible' | 'fading' | 'done'

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, durationMs);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, durationMs + 350);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs]);

  if (phase === 'done') return null;

  return (
    <div
      role="status"
      aria-label={`Loading ${businessName}`}
      className={cn(
        'fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900 px-6 text-center transition-opacity duration-300',
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      )}
    >
      <div className="flex flex-col items-center gap-4">
        <BrandLogo
          alt={`${businessName} Logo`}
          className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-contain shadow-lg ring-1 ring-white/10"
        />
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {businessName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Manufacturing Operations &amp; Ledger
          </p>
        </div>
      </div>
    </div>
  );
}
