import React from 'react';
import { useAskSaathi } from '@ask-saathi/plugin';

import imageHero from './assets/home/image-hero.png';
import iconAmenitiesIllustration from './assets/home/icon-amenities-illustration.png';
import iconVisitorsIllustration from './assets/home/icon-visitors-illustration.png';
import discoverBg1 from './assets/home/discover-bg-1.png';
import discoverIcon1 from './assets/home/discover-icon-1.png';
import discoverBg2 from './assets/home/discover-bg-2.png';
import discoverIcon2 from './assets/home/discover-icon-2.png';
import discoverBg3 from './assets/home/discover-bg-3.png';
import discoverIcon3 from './assets/home/discover-icon-3.png';
import spotlight1 from './assets/home/spotlight-1.png';
import spotlight2 from './assets/home/spotlight-2.png';
import gallery1 from './assets/home/gallery-1.png';
import gallery2 from './assets/home/gallery-2.png';
import gallery3 from './assets/home/gallery-3.png';
import gallery4 from './assets/home/gallery-4.png';
import iconCornerArrow from './assets/home/icon-corner-arrow.svg';
import iconChevron from './assets/home/icon-chevron.svg';
import iconStar from './assets/home/icon-star.svg';
import iconStar2 from './assets/home/icon-star-2.svg';
import iconStar3 from './assets/home/icon-star-3.svg';
import iconSpotlightArrow from './assets/home/icon-spotlight-arrow.svg';
import iconExpecting1 from './assets/home/icon-expecting-1.svg';
import iconExpecting2 from './assets/home/icon-expecting-2.svg';
import iconExpecting3 from './assets/home/icon-expecting-3.svg';
import iconExpecting4 from './assets/home/icon-expecting-4.svg';
import iconIssue1 from './assets/home/icon-issue-1.svg';
import iconIssue2 from './assets/home/icon-issue-2.svg';
import iconClubhouse from './assets/home/icon-clubhouse.svg';
import iconPhone from './assets/home/icon-phone.svg';
import dividerLine from './assets/home/divider-line.svg';
import iconLocationPin from './assets/home/icon-location-pin.svg';
import iconChevronDown from './assets/home/icon-chevron-down.svg';
import iconAdminTools from './assets/home/icon-admin-tools.svg';
import iconSos from './assets/home/icon-sos.svg';
import iconNavHome from './assets/home/icon-nav-home.svg';
import iconNavAskSaathi from './assets/home/icon-nav-ask-saathi.svg';

const cardStyle: React.CSSProperties = {
  background: 'var(--bg-bg-card)',
  border: '1px solid var(--card)',
  borderRadius: 'var(--radius-card)',
  boxShadow: '4px 4px 20px rgba(174, 105, 85, 0.16)',
};

/** Same radial gradient as the Figma-exported "core" circle's data-URI fill. */
const chipCoreGradient =
  'radial-gradient(circle at 30% 25%, #f5ded5 0%, #f3bca8 25%, #f29a7a 50%, #f0784d 75%, #ef6736 87.5%, #ee561f 100%)';

function StatCard({
  label,
  value,
  sublabel,
  illustration,
}: {
  label: string;
  value: string;
  sublabel: string;
  illustration: string;
}) {
  return (
    <div
      style={{
        ...cardStyle,
        flex: 1,
        minWidth: 0,
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        position: 'relative',
        overflow: 'hidden',
        minHeight: 108,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 14, color: 'var(--secondary)' }}>
          {label}
        </p>
        <img src={iconCornerArrow} alt="" width={16} height={16} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>{value}</p>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--tertiary)' }}>{sublabel}</p>
      </div>
      <img
        src={illustration}
        alt=""
        aria-hidden="true"
        style={{ position: 'absolute', right: -8, bottom: -8, width: 56, height: 56, objectFit: 'contain', opacity: 0.9 }}
      />
    </div>
  );
}

interface ChipFragment {
  src: string;
  top: string;
  right: string;
  bottom: string;
  left: string;
}

/**
 * Reconstructs the Figma "unit-card" chip icon exactly: 3 concentric circles
 * (outer tint, mid btn-secondary, core orange gradient) with the icon glyph
 * itself made of 1, 2, or 4 thin stroke fragments layered inside the core at
 * their exact inset percentages — this is why a single fragment alone
 * rendered as a "broken" partial icon before.
 */
function ChipIcon({ fragments }: { fragments: ChipFragment[] }) {
  return (
    <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#f2e8e4', position: 'relative', display: 'block', flexShrink: 0 }}>
      <span style={{ position: 'absolute', inset: '7.14%', borderRadius: '50%', background: 'var(--btn-btn-secondry)' }}>
        <span
          style={{
            position: 'absolute',
            inset: '8.33%',
            borderRadius: '50%',
            background: chipCoreGradient,
            boxShadow: '2.25px 2.25px 6.75px rgba(238, 86, 31, 0.12)',
            overflow: 'visible',
          }}
        >
          {fragments.map((f) => (
            <img
              key={f.src}
              src={f.src}
              alt=""
              style={{ position: 'absolute', top: f.top, right: f.right, bottom: f.bottom, left: f.left, width: '100%', height: '100%' }}
            />
          ))}
        </span>
      </span>
    </span>
  );
}

function IdeaChip({ fragments, label }: { fragments: ChipFragment[]; label: string }) {
  return (
    <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: 4, padding: 12, flexShrink: 0 }}>
      <ChipIcon fragments={fragments} />
      <p style={{ margin: 0, fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap' }}>{label}</p>
    </div>
  );
}

function DiscoverCard({ bg, icon, label }: { bg: string; icon: string; label: string }) {
  return (
    <div
      style={{
        width: 140,
        height: 210,
        borderRadius: 12,
        border: '1px solid var(--card)',
        boxShadow: '4px 4px 20px rgba(174, 105, 85, 0.16)',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <img src={bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <img
        src={icon}
        alt=""
        style={{
          position: 'absolute',
          left: '50%',
          top: 'calc(50% - 20px)',
          transform: 'translate(-50%, -50%)',
          width: 86,
          height: 86,
          objectFit: 'contain',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 24,
          transform: 'translateX(-50%)',
          color: '#fff',
          textAlign: 'center',
          fontFamily: "'Playfair Display', serif",
          fontWeight: 500,
          fontSize: 14,
          width: 94,
        }}
      >
        <div style={{ width: 48, height: 2, background: 'rgba(255,255,255,0.6)', margin: '0 auto 12px' }} />
        {label}
      </div>
    </div>
  );
}

function SpotlightCard({ bg, title, lines }: { bg: string; title: string; lines: string[] }) {
  return (
    <div
      style={{
        width: 298,
        height: 286,
        borderRadius: 12,
        border: '1px solid var(--card)',
        boxShadow: '4px 4px 20px rgba(174, 105, 85, 0.25)',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <img src={bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: 12,
          background: 'linear-gradient(to bottom, rgba(18,18,18,0), #121212 65%)',
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <p style={{ margin: 0, fontSize: 14, fontWeight: 500 }}>{title}</p>
        {lines.map((line) => (
          <p key={line} style={{ margin: 0, fontSize: 12, fontWeight: 400 }}>
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

function GalleryTile({
  bg,
  label,
  x,
  y,
  w,
  h,
}: {
  bg: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 12, overflow: 'hidden' }}>
      <img src={bg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: 8,
          background: 'linear-gradient(to bottom, rgba(18,18,18,0), rgba(18,18,18,0.4))',
          color: '#fff',
          fontSize: 14,
          fontWeight: 500,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function NavItem({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        width: 56,
        padding: '8px 4px',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: active ? 'var(--brand)' : 'var(--secondary)',
      }}
    >
      <span style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {icon}
      </span>
      <span style={{ fontSize: 12, fontWeight: active ? 700 : 400, whiteSpace: 'nowrap' }}>{label}</span>
    </button>
  );
}

/**
 * My Unit / Activity / Profile nav icons: the Figma exports for these are
 * each composited from many tiny sub-pixel primitives (a 6-square grid, a
 * CSS-drawn bell outline, etc). Hand-drawn equivalents here instead of
 * fragment-compositing them — same iconography (building / bell / person),
 * crisp at 20px, and they inherit the tab's active/inactive color via
 * currentColor rather than needing separate colored asset variants.
 */
function MyUnitIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M4 8.5L10 4l6 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="4.5" y="8.5" width="11" height="8" rx="1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="8.5" y="12" width="3" height="4.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ActivityIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M5.5 14.5V9a4.5 4.5 0 0 1 9 0v5.5L16 16H4l1.5-1.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M8.5 17a1.5 1.5 0 0 0 3 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="6.8" r="3" stroke="currentColor" strokeWidth="1.3" />
      <path d="M4.5 16.5c0-3 2.9-5 5.5-5s5.5 2 5.5 5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

const EXPECTING_FRAGMENTS: ChipFragment[] = [
  { src: iconExpecting1, top: '56.67%', right: '41.11%', bottom: '30%', left: '27.78%' },
  { src: iconExpecting2, top: '30%', right: '47.78%', bottom: '52.22%', left: '34.45%' },
  { src: iconExpecting3, top: '41.11%', right: '34.44%', bottom: '45.56%', left: '65.56%' },
  { src: iconExpecting4, top: '47.78%', right: '27.78%', bottom: '52.22%', left: '58.89%' },
];

const ISSUE_FRAGMENTS: ChipFragment[] = [
  { src: iconIssue1, top: '28.12%', right: '31.56%', bottom: '36.88%', left: '29.06%' },
  { src: iconIssue2, top: '58.75%', right: '31.56%', bottom: '28.13%', left: '48.75%' },
];

const CLUBHOUSE_FRAGMENTS: ChipFragment[] = [{ src: iconClubhouse, top: '20%', right: '20%', bottom: '20%', left: '20%' }];

/**
 * Faithful adaptation of the Figma "home" screen (node 139:8615) — the
 * Anacity resident-app home screen that "Ask Saathi" mounts into via the
 * bottom nav. Real assets/colors/type from the design; a few deliberate
 * simplifications where fidelity cost outweighed value for a demo host app:
 * - No fake iOS status bar (clock/signal/battery) — meaningless in a real
 *   browser; kept the *meaningful* overlay chrome (location pill, admin
 *   tools, SOS).
 * - Decorative gradient-blob glows behind the Discover cards are omitted —
 *   barely perceptible against the photo backgrounds in the actual design.
 * - My Unit / Activity / Profile nav icons are hand-drawn equivalents (see
 *   comment above); Home and Ask Saathi use the exact exported assets.
 */
export function Home() {
  const { open, enabled } = useAskSaathi();

  return (
    <div
      style={{
        width: 360,
        margin: '0 auto',
        background: 'var(--bg-bg-screen)',
        position: 'relative',
        minHeight: '100vh',
        fontFamily: "'Manrope', sans-serif",
        color: 'var(--default)',
        fontSize: 14,
        paddingBottom: 110,
        overflowX: 'hidden',
      }}
    >
      {/* Hero */}
      <div style={{ position: 'relative', height: 320, overflow: 'hidden' }}>
        <img src={imageHero} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />

        {/* Top scrim + location/admin/SOS row */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            background: 'linear-gradient(to bottom, rgba(18,18,18,0.4), rgba(18,18,18,0))',
            padding: '16px 16px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              borderRadius: 12,
              background: 'rgba(18,18,18,0.2)',
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
              color: '#fff',
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            <img src={iconLocationPin} alt="" width={12} height={12} />
            Reside Inn Avenue
            <img src={iconChevronDown} alt="" width={12} height={12} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 12,
                background: 'rgba(18,18,18,0.2)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img src={iconAdminTools} alt="Admin tools" width={16} height={16} />
            </div>
            <img src={iconSos} alt="SOS" width={40} height={32} />
          </div>
        </div>

        {/* Carousel dots */}
        <div
          style={{
            position: 'absolute',
            bottom: 38,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 4,
          }}
        >
          <div style={{ width: 6, height: 6, borderRadius: 2, background: 'var(--brand)' }} />
          <div style={{ width: 6, height: 6, borderRadius: 2, background: 'var(--bg-bg-card)' }} />
          <div style={{ width: 6, height: 6, borderRadius: 2, background: 'var(--bg-bg-card)' }} />
          <div style={{ width: 6, height: 6, borderRadius: 2, background: 'var(--bg-bg-card)' }} />
        </div>
      </div>

      {/* Content sheet */}
      <div
        style={{
          position: 'relative',
          marginTop: -20,
          background: 'var(--bg-bg-screen)',
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 32,
          overflowX: 'hidden',
        }}
      >
        <div style={{ width: 24, height: 4, borderRadius: 40, background: '#adadad', opacity: 0.8, margin: '0 auto' }} />

        {/* Today at Glance */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', minWidth: 0 }}>
          <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 20 }}>
            Today at <span style={{ color: 'var(--brand)' }}>Glance!</span>
          </p>
          <div style={{ display: 'flex', gap: 16, width: '100%', minWidth: 0 }}>
            <StatCard label="Amenities" value="01" sublabel="Bookings" illustration={iconAmenitiesIllustration} />
            <StatCard label="Visitors" value="08" sublabel="Today's Visitors" illustration={iconVisitorsIllustration} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <span style={{ color: 'var(--brand)', fontSize: 12, fontWeight: 500 }}>View More</span>
            <img src={iconChevron} alt="" width={16} height={16} style={{ transform: 'rotate(180deg)' }} />
          </div>
        </div>

        {/* Announcements / ideas (edge-to-edge) */}
        <div style={{ background: 'var(--bg-active)', margin: '0 -16px', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <img src={iconStar} alt="" width={18} height={18} />
            <p style={{ margin: 0, fontWeight: 500 }}>A few ideas to get you started</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <IdeaChip fragments={EXPECTING_FRAGMENTS} label="Expecting someone?" />
            <IdeaChip fragments={ISSUE_FRAGMENTS} label="Facing an issue?" />
            <IdeaChip fragments={CLUBHOUSE_FRAGMENTS} label="Heading to Clubhouse?" />
          </div>
        </div>

        {/* Discover */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', minWidth: 0 }}>
          <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 20 }}>
            Discover<span style={{ color: 'var(--brand)' }}>!</span>
          </p>
          <div style={{ display: 'flex', gap: 16, overflowX: 'auto', width: '100%', paddingBottom: 4 }}>
            <DiscoverCard bg={discoverBg1} icon={discoverIcon1} label="My Actions" />
            <DiscoverCard bg={discoverBg2} icon={discoverIcon2} label="Incident Reporting" />
            <DiscoverCard bg={discoverBg3} icon={discoverIcon3} label="Explore All" />
          </div>
        </div>

        {/* In Spotlight */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 20 }}>
              In <span style={{ color: 'var(--brand)' }}>Spotlight</span>
            </p>
            <img src={iconSpotlightArrow} alt="" width={24} height={24} />
          </div>
          <div style={{ display: 'flex', gap: 16, overflowX: 'auto', width: '100%', paddingBottom: 4 }}>
            <SpotlightCard bg={spotlight1} title="We're conducting a basketball game." lines={["Join us for an exciting basketball tournament where teams compete..."]} />
            <SpotlightCard bg={spotlight2} title="Barbecue Night" lines={['Tue, 13 Jan onwards', 'AED 20 onwards']} />
          </div>
        </div>

        {/* Explore gallery (edge-to-edge) */}
        <div style={{ background: 'var(--bg-active)', margin: '0 -16px', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <img src={iconStar2} alt="" width={18} height={18} />
            <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 20 }}>Explore</p>
            <img src={iconStar2} alt="" width={18} height={18} />
          </div>
          <p style={{ margin: 0, textAlign: 'center', fontSize: 12, fontWeight: 500, color: 'var(--secondary)', textTransform: 'uppercase' }}>
            Your moments, beautifully shot
          </p>
          <div style={{ position: 'relative', height: 440, width: '100%' }}>
            <GalleryTile bg={gallery1} label="Pottery Class" x={0} y={0} w={159} h={214} />
            <GalleryTile bg={gallery2} label="Yoga Camp" x={170} y={0} w={159} h={174} />
            <GalleryTile bg={gallery3} label="Basketball Tournament" x={0} y={226} w={159} h={214} />
            <GalleryTile bg={gallery4} label="Sip & Paint" x={170} y={186} w={159} h={254} />
          </div>
        </div>

        {/* Reach Out to Us */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', minWidth: 0 }}>
          <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontSize: 20 }}>Reach Out to Us</p>
          <div style={{ ...cardStyle, width: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--secondary)' }}>For any assistance, call us or write us on:</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src={iconPhone} alt="" width={16} height={16} />
                <p style={{ margin: 0 }}>Abdul Qasim</p>
              </div>
              <img src={dividerLine} alt="" style={{ width: '100%', height: 1 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: 'var(--secondary)' }}>
                <p style={{ margin: 0, fontWeight: 500 }}>Available hours</p>
                <p style={{ margin: 0 }}>9:00am - 7:00pm - (Monday - Friday)</p>
                <p style={{ margin: 0 }}>9:00 am - 5:00pm - Saturday</p>
                <p style={{ margin: 0 }}>Sunday closed</p>
              </div>
            </div>
            <div style={{ display: 'flex', borderTop: '0.5px solid var(--card)', height: 42 }}>
              <a
                href="mailto:info@resideinnavenue.example"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRight: '0.5px solid var(--card)',
                  color: 'var(--brand)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                }}
              >
                Email
              </a>
              <a
                href="tel:+918088611229"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand)',
                  fontWeight: 600,
                  fontSize: 14,
                  textDecoration: 'none',
                }}
              >
                Call Now
              </a>
            </div>
          </div>
        </div>

        {/* Footer note */}
        <div style={{ position: 'relative', opacity: 0.3, width: '100%' }}>
          <p style={{ margin: 0, fontFamily: "'Playfair Display', serif", fontStyle: 'italic', fontSize: 24, lineHeight: '28px', color: 'var(--secondary)' }}>
            A better living experience starts here
          </p>
          <img src={iconStar3} alt="" width={18} height={18} style={{ position: 'absolute', left: 121, top: 36 }} />
        </div>
      </div>

      {/* Bottom nav */}
      <div
        style={{
          position: 'fixed',
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: 0,
          width: 360,
          height: 80,
          background: 'linear-gradient(to bottom, rgba(235,235,235,0), var(--bg-bg-card))',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        <nav
          style={{
            marginBottom: 24,
            width: 328,
            height: 70,
            borderRadius: 400,
            background: 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            boxShadow: '4px 8px 20px rgba(238, 86, 31, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: 12,
          }}
        >
          <NavItem icon={<img src={iconNavHome} alt="" width={20} height={20} />} label="Home" active />
          <NavItem icon={<MyUnitIcon />} label="My Unit" />
          {enabled && (
            <NavItem icon={<img src={iconNavAskSaathi} alt="" width={20} height={20} />} label="Ask Saathi" onClick={open} />
          )}
          <NavItem icon={<ActivityIcon />} label="Activity" />
          <NavItem icon={<ProfileIcon />} label="Profile" />
        </nav>
      </div>
    </div>
  );
}
