import { useId } from 'react';

const SKIN = '#F2C4A0';
const SKIN_SHADE = '#E5AE87';
const HAIR = '#3B2A25';
const INK = '#2D2D2D';
const CORAL = '#FF613A';

function Face() {
  return (
    <>
      <circle cx="42" cy="44" r="1.8" fill={INK} />
      <circle cx="54" cy="44" r="1.8" fill={INK} />
      <path d="M43.5 50.5q4.5 4 9 0" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="38.5" cy="49" r="2.6" fill={CORAL} opacity="0.25" />
      <circle cx="57.5" cy="49" r="2.6" fill={CORAL} opacity="0.25" />
    </>
  );
}

/** Traveler avatars for the sign-up gender picker, drawn in the MGT palette. */
const BACKGROUNDS = { male: '#EAF0F8', female: '#FFF0EB', other: '#E8F3EE' };

export function GenderAvatar({ gender, size = 52 }: { gender: 'male' | 'female' | 'other'; size?: number }) {
  const clipId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <clipPath id={clipId}><circle cx="48" cy="48" r="48" /></clipPath>
      <rect width="96" height="96" clipPath={`url(#${clipId})`} fill={BACKGROUNDS[gender]} />
      <g clipPath={`url(#${clipId})`}>
        <g transform="translate(48 56) scale(1.12) translate(-48 -56)">
        {gender === 'other' ? (
          <>
            <path d="M14 96c0-19 15-31 34-31s34 12 34 31z" fill="#287A55" />
            <rect x="42" y="54" width="12" height="12" rx="4" fill={SKIN_SHADE} />
            <path d="M40 65q8 8 16 0z" fill={SKIN_SHADE} />
            <path d="M44 72v10M52 72v10" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <path d="M31 44c0-6 2-10 4-12v18c-2-1-4-3-4-6zM65 44c0-6-2-10-4-12v18c2-1 4-3 4-6z" fill={HAIR} />
            <ellipse cx="48" cy="42" rx="15" ry="17" fill={SKIN} />
            <path d="M32 37c0-12 7-19 16-19s16 7 16 19z" fill={CORAL} />
            <rect x="31" y="33" width="34" height="6" rx="3" fill="#E9502D" />
            <circle cx="48" cy="17" r="3.5" fill="#E9502D" />
            <Face />
          </>
        ) : gender === 'male' ? (
          <>
            <path d="M14 96c0-19 15-31 34-31s34 12 34 31z" fill="#3568A8" />
            <rect x="42" y="54" width="12" height="12" rx="4" fill={SKIN_SHADE} />
            <path d="M40 65q8 8 16 0z" fill={SKIN_SHADE} />
            <path d="M27 71L70 96" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
            <circle cx="33" cy="44" r="3.5" fill={SKIN} />
            <circle cx="63" cy="44" r="3.5" fill={SKIN} />
            <ellipse cx="48" cy="42" rx="15" ry="17" fill={SKIN} />
            <path d="M32.5 42c-1-14 6-22 16-22c8 0 13 3 15 8c1.5 4 1.5 9 1 14c-1-5-3-8-5-9.5c-6 2-15 2-21-1c-3 2-5 6-6 10.5z" fill={HAIR} />
            <path d="M44 21c4-4 12-4 16 1c-5-1-10 0-16-1z" fill={HAIR} />
            <Face />
          </>
        ) : (
          <>
            <path d="M30 44c0-14 8-22 18-22s18 8 18 22v22c0 3-3 5-6 5H36c-3 0-6-2-6-5z" fill={HAIR} />
            <path d="M14 96c0-19 15-31 34-31s34 12 34 31z" fill={CORAL} />
            <rect x="42" y="54" width="12" height="12" rx="4" fill={SKIN_SHADE} />
            <path d="M41 64q7 9 14 0z" fill={SKIN_SHADE} />
            <ellipse cx="48" cy="42" rx="15" ry="17" fill={SKIN} />
            <path d="M33 40c1-9 7-14 15-14s14 5 15 14c-6-1-11-4-14-8-3 4-9 7-16 8z" fill={HAIR} />
            <path d="M35 29c0-9 6-14 13-14s13 5 13 14z" fill="#F0D6AE" />
            <rect x="35" y="24.5" width="26" height="4" fill={CORAL} />
            <ellipse cx="48" cy="29.5" rx="24" ry="5" fill="#E8C99B" />
            <circle cx="33.5" cy="50" r="1.8" fill="#E8C99B" />
            <circle cx="62.5" cy="50" r="1.8" fill="#E8C99B" />
            <Face />
          </>
        )}
        </g>
      </g>
    </svg>
  );
}
