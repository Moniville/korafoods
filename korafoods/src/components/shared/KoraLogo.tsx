interface KoraEmblemProps {
  className?: string;
  color?: string;
}

/**
 * Circular interwoven 4-fork gathering emblem from the approved KORA brand identity (Concepts B & C).
 */
export function KoraEmblem({
  className = 'w-8 h-8',
  color = 'currentColor',
}: KoraEmblemProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="45" stroke={color} strokeWidth="5.5" />
      <circle cx="50" cy="50" r="37" stroke={color} strokeWidth="2.5" strokeOpacity="0.45" />
      {[0, 90, 180, 270].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 50 50)`}>
          {/* Handle arching along outer ring into central knot */}
          <path
            d="M 22 25 C 33 14, 52 14, 65 24 L 46 43"
            stroke={color}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Fork head collar and three tines */}
          <path
            d="M 42 39 L 50 47"
            stroke={color}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M 44 37 L 33 26 M 47 40 L 36 29 M 50 43 L 39 32"
            stroke={color}
            strokeWidth="2.7"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}

interface KoraLogoProps {
  variant?: 'integrated' | 'stacked' | 'mark';
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function KoraLogo({
  variant = 'integrated',
  tone = 'light',
  size = 'md',
  showTagline = false,
}: KoraLogoProps) {
  const wordColor = tone === 'dark' ? 'text-soft-cream' : 'text-deep-forest-green';
  const markColor = tone === 'dark' ? '#B9A16A' : '#D18B50';

  if (variant === 'mark') {
    const dim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';
    return <KoraEmblem className={dim} color={tone === 'dark' ? '#F3EBDD' : '#243B30'} />;
  }

  if (variant === 'stacked') {
    const emblemSize = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';
    const textSize =
      size === 'sm' ? 'text-2xl' : size === 'lg' ? 'text-4xl' : 'text-3xl';
    return (
      <span className="inline-flex flex-col items-center gap-1.5 select-none">
        <KoraEmblem className={emblemSize} color={markColor} />
        <span
          className={`font-display font-semibold tracking-[0.06em] leading-none ${textSize} ${wordColor}`}
        >
          KORA
        </span>
        {showTagline && (
          <span
            className={`font-body text-xs ${
              tone === 'dark' ? 'text-soft-cream/85' : 'text-secondary'
            }`}
          >
            A taste of Africa. A place for everyone.
          </span>
        )}
      </span>
    );
  }

  // Concept C: Integrated Brandmark (K + circular emblem inside O + RA)
  const letterSize =
    size === 'sm'
      ? 'text-2xl'
      : size === 'lg'
        ? 'text-4xl sm:text-[42px]'
        : 'text-[30px]';
  const ringSize =
    size === 'sm'
      ? 'w-[21px] h-[21px]'
      : size === 'lg'
        ? 'w-[34px] h-[34px]'
        : 'w-[26px] h-[26px]';

  return (
    <span className="inline-flex flex-col select-none">
      <span
        className={`inline-flex items-center font-display font-semibold tracking-[0.04em] leading-none ${letterSize} ${wordColor}`}
      >
        <span>K</span>
        <span className="inline-flex items-center justify-center mx-[1px]">
          <KoraEmblem className={ringSize} color={markColor} />
        </span>
        <span>RA</span>
      </span>
      {showTagline && (
        <span
          className={`font-body text-[11px] mt-1 ${
            tone === 'dark' ? 'text-soft-cream/85' : 'text-secondary'
          }`}
        >
          A taste of Africa. A place for everyone.
        </span>
      )}
    </span>
  );
}
