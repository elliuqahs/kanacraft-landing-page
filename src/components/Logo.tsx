import { MARK } from '@/game/mark';
/** two versions: navy tile on light pages, cream tile on dark ones */
export default function Logo({ size = 36, dark = false }: { size?: number; dark?: boolean }) {
  return (
    <svg viewBox="-14 -14 92 92" width={size} height={size} role="img" aria-label="KanaCraft" style={{ borderRadius: size * 0.26, background: dark ? '#F8F6F0' : '#22348C', flex: 'none' }}>
      <path d={MARK} fill={dark ? '#22348C' : '#F8F6F0'} fillRule="evenodd" />
    </svg>
  );
}
