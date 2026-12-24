import { useId } from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  light?: boolean;
  className?: string;
}

export default function Logo({ light = false, className = '' }: LogoProps) {
  const ink = light ? '#F7F5F0' : '#232321';
  const gold = light ? '#D8C7A4' : '#927A4F';
  const maskId = useId().replace(/:/g, '');
  const inkMask = `${maskId}-ink`;
  const goldMask = `${maskId}-gold`;

  return (
    <Link
      to="/"
      aria-label="SoilSync — home"
      className={`group inline-flex shrink-0 items-center gap-2.5 ${className}`}
    >
      <svg
        viewBox="0 0 36 36"
        className="h-[33px] w-[33px] shrink-0 transition-transform duration-500 ease-out group-hover:-rotate-12"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <mask id={inkMask} maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36">
            <rect width="36" height="36" fill="#fff" />
            <circle cx="21.78" cy="14.22" r="2.7" fill="#000" />
          </mask>
          <mask id={goldMask} maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36">
            <rect width="36" height="36" fill="#fff" />
            <circle cx="14.22" cy="21.78" r="2.7" fill="#000" />
          </mask>
        </defs>
        <circle
          cx="13.6"
          cy="13.6"
          r="8.2"
          stroke={ink}
          strokeWidth="2.2"
          mask={`url(#${inkMask})`}
        />
        <circle
          cx="22.4"
          cy="22.4"
          r="8.2"
          stroke={gold}
          strokeWidth="2.2"
          mask={`url(#${goldMask})`}
        />
      </svg>
      <span
        className={`text-[19px] font-extrabold leading-none tracking-[0.16em] ${
          light ? 'text-cream' : 'text-ink'
        }`}
      >
        SOIL
        <span className={light ? 'text-gold-light' : 'text-gold-dark'}>SYNC</span>
      </span>
    </Link>
  );
}
