import { UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';

interface KoraImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function KoraImage({ src, alt, className = 'w-full h-full object-cover' }: KoraImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high flex flex-col items-center justify-center gap-2 p-4 text-center text-on-surface-variant"
      >
        <UtensilsCrossed className="w-7 h-7 text-primary opacity-75" aria-hidden="true" />
        <span className="font-label text-xs text-on-surface-variant line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
