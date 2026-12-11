import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Displays custom /logo.png if provided in client/public/logo.png,
 * otherwise falls back to the built-in /logo.svg Prime Rope emblem.
 */
export function BrandLogo({
  alt = 'Prime Rope Logo',
  className = 'h-9 w-9 rounded-lg object-contain',
}) {
  const [src, setSrc] = useState('/logo.png');

  return (
    <img
      src={src}
      alt={alt}
      onError={() => {
        if (src !== '/logo.svg') {
          setSrc('/logo.svg');
        }
      }}
      className={cn('shrink-0', className)}
    />
  );
}
