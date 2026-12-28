import React from 'react';

interface PassportStampSvgProps {
  destId?: string;
  countryCode: string;
  countryName: string;
  date?: string;
  inkColor: string;
  rotation?: number;
  size?: number;
}

/**
 * Renders a clean, unclipped circular English-only ink passport stamp showing
 * ONLY the Country Name in English and its iconic landmark vector silhouette
 * (Pyramids, Eiffel Tower, Mt. Fuji, Colosseum, Big Ben, etc.).
 */
export const PassportStampSvg: React.FC<PassportStampSvgProps> = ({
  destId,
  countryCode,
  countryName,
  inkColor,
  rotation = -6,
  size = 104,
}) => {
  const id = (destId || '').toLowerCase();
  const code = (countryCode || '').toUpperCase();
  const cleanName = (countryName || 'WORLD')
    .replace(/\s*\(VIP\)\s*/gi, '')
    .trim()
    .toUpperCase();
  const safeUid = `ps-${id || 'gen'}-${code.replace(/[^a-zA-Z0-9]/g, '')}-${cleanName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}`;

  const fontSize = cleanName.length > 12 ? 7.8 : cleanName.length > 8 ? 8.8 : 9.8;

  const renderLandmark = () => {
    if (id === 'egypt' || code.startsWith('EGY')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.16" strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="80" cy="48" r="6" fillOpacity="0.28" />
          <polygon points="35,80 56,50 77,80" />
          <polygon points="60,80 76,58 92,80" fillOpacity="0.24" />
          <polygon points="27,80 39,63 51,80" />
          <line x1="25" y1="80" x2="95" y2="80" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'france' || code.startsWith('FRA')) {
      return (
        <g stroke={inkColor} fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="60" y1="35" x2="60" y2="43" />
          <path d="M60 42 L55 57 L50 69 L42 82" />
          <path d="M60 42 L65 57 L70 69 L78 82" />
          <line x1="53" y1="57" x2="67" y2="57" />
          <line x1="47" y1="69" x2="73" y2="69" />
          <path d="M51 82 Q60 69 69 82" />
          <line x1="36" y1="82" x2="84" y2="82" strokeWidth="2" />
        </g>
      );
    }

    if (id === 'japan' || code.startsWith('JPN')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="78" cy="46" r="7.5" fillOpacity="0.32" />
          <path d="M30 80 L53 48 L60 51 L67 48 L90 80 Z" />
          <path d="M49 54 L53 48 L60 51 L67 48 L71 54 L65 56 L60 53 L55 56 Z" fill={inkColor} fillOpacity="0.36" />
          <line x1="25" y1="80" x2="95" y2="80" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'italy' || code.startsWith('ITA')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 80 L34 53 L55 53 L55 49 L86 58 L86 80 Z" />
          <line x1="34" y1="62" x2="86" y2="62" />
          <line x1="34" y1="71" x2="86" y2="71" />
          {[41, 51, 61, 71, 80].map((x) => (
            <rect key={x} x={x - 2.4} y="64" width="4.8" height="5.5" rx="2" fill="none" />
          ))}
          {[41, 51, 61, 71, 80].map((x) => (
            <rect key={`b-${x}`} x={x - 2.4} y="73" width="4.8" height="6.5" rx="2" fill="none" />
          ))}
          <line x1="28" y1="80" x2="92" y2="80" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'uk' || code.startsWith('GBR')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="60,34 53,48 67,48" />
          <rect x="52" y="48" width="16" height="14" rx="1" />
          <circle cx="60" cy="55" r="4" fill="none" />
          <line x1="60" y1="55" x2="60" y2="52" strokeWidth="1.3" />
          <line x1="60" y1="55" x2="62.5" y2="56" strokeWidth="1.3" />
          <rect x="53" y="62" width="14" height="20" />
          <line x1="34" y1="82" x2="86" y2="82" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'uae' || code.startsWith('UAE')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 33 L58 58 L53 82 L67 82 L62 58 Z" />
          <rect x="40" y="66" width="9" height="16" />
          <rect x="71" y="62" width="9" height="20" />
          <line x1="30" y1="82" x2="90" y2="82" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'turkey' || code.startsWith('TUR')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M42 80 L42 66 Q60 48 78 66 L78 80 Z" />
          <line x1="35" y1="80" x2="35" y2="47" strokeWidth="2.2" />
          <circle cx="79" cy="45" r="6" fillOpacity="0.26" />
          <line x1="28" y1="80" x2="92" y2="80" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'usa' || code.startsWith('USA')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M48 82 L53 58 L67 58 L72 82 Z" />
          <path d="M51 58 Q60 46 69 58" />
          <line x1="60" y1="48" x2="60" y2="38" />
          <line x1="51" y1="51" x2="43" y2="44" />
          <line x1="69" y1="51" x2="77" y2="44" />
          <line x1="36" y1="82" x2="84" y2="82" strokeWidth="1.8" />
        </g>
      );
    }

    if (id === 'australia' || code.startsWith('AUS')) {
      return (
        <g stroke={inkColor} fill={inkColor} fillOpacity="0.18" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M32 78 Q44 50 56 78 Z" />
          <path d="M49 78 Q62 46 76 78 Z" />
          <path d="M67 78 Q78 57 90 78 Z" />
          <line x1="25" y1="78" x2="95" y2="78" strokeWidth="1.8" />
        </g>
      );
    }

    // Minimal globe + landmark arch fallback for all other destinations
    return (
      <g stroke={inkColor} fill={inkColor} fillOpacity="0.14" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="60" cy="63" r="18" fill="none" />
        <ellipse cx="60" cy="63" rx="9" ry="18" fill="none" />
        <line x1="42" y1="63" x2="78" y2="63" />
        <line x1="45" y1="54" x2="75" y2="54" strokeWidth="1.2" />
        <line x1="45" y1="72" x2="75" y2="72" strokeWidth="1.2" />
      </g>
    );
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      overflow="visible"
      className="shrink-0 select-none"
      style={{transform: `rotate(${rotation}deg)`, opacity: 0.9}}
      aria-label={`${cleanName} stamp`}
    >
      <defs>
        <path id={`${safeUid}-arc`} d="M 18,62 A 42,42 0 1,1 102,62" />
      </defs>

      {/* Authentic Circular Double Ink Ring with generous inner breathing room */}
      <circle
        cx="60"
        cy="60"
        r="53"
        fill={inkColor}
        fillOpacity="0.04"
        stroke={inkColor}
        strokeWidth="2.6"
        strokeDasharray="10 3"
      />
      <circle
        cx="60"
        cy="60"
        r="47"
        fill="none"
        stroke={inkColor}
        strokeWidth="1.3"
      />

      {/* Curved English Country Name ONLY */}
      <text
        fill={inkColor}
        fontSize={fontSize}
        fontWeight="900"
        letterSpacing="1.6"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        <textPath href={`#${safeUid}-arc`} startOffset="50%" textAnchor="middle">
          {cleanName}
        </textPath>
      </text>

      {/* Iconic Landmark Vector */}
      {renderLandmark()}
    </svg>
  );
};
