import { OG_FONT_STACK, OG_FONT_WEIGHT } from '../theme';

const INK = '#1a1a1a';
const MUTED = '#5c5c5c';
const FAINT = '#8f8f8f';

export default function SiteCard({
  brand,
  tagline,
  siteHost,
}: {
  brand: string;
  tagline: string;
  siteHost: string;
}) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: 24,
        width: '100%',
        height: '100%',
        padding: '0 68px',
        backgroundColor: '#ffffff',
        overflow: 'hidden',
        fontFamily: OG_FONT_STACK.display,
      }}
    >
      <div
        style={{
          display: 'flex',
          fontFamily: OG_FONT_STACK.display,
          fontSize: 112,
          fontWeight: OG_FONT_WEIGHT.extrabold,
          lineHeight: 1.1,
          letterSpacing: -1.5,
          color: INK,
        }}
      >
        {brand}
      </div>
      {tagline && (
        <div
          style={{
            display: 'flex',
            fontFamily: OG_FONT_STACK.display,
            fontSize: 38,
            fontWeight: OG_FONT_WEIGHT.medium,
            lineHeight: 1.3,
            letterSpacing: 1.2,
            color: MUTED,
          }}
        >
          {tagline}
        </div>
      )}
      {siteHost && (
        <div
          style={{
            position: 'absolute',
            left: 68,
            right: 68,
            bottom: 56,
            display: 'flex',
            fontFamily: OG_FONT_STACK.display,
            fontSize: 22,
            fontWeight: OG_FONT_WEIGHT.medium,
            letterSpacing: 0.3,
            color: FAINT,
          }}
        >
          {siteHost}
        </div>
      )}
    </div>
  );
}
