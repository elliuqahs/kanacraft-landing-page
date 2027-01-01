import { MARK } from '@/game/mark';
export default function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="-14 -14 92 92" width={size} height={size} role="img" aria-label="KanaCraft" style={{ borderRadius: size * 0.26, background: '#22348C', flex: 'none' }}>
      <path d={MARK} fill="#F8F6F0" fillRule="evenodd" />
    </svg>
  );
}
