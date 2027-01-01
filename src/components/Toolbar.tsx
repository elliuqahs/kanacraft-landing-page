'use client';
import { useKC, type TimeMode } from '@/game/store';
import s from './toolbar.module.css';

const TIMES: TimeMode[] = ['auto', 'dawn', 'noon', 'dusk', 'night'];
export default function Toolbar() {
  const { time, zoom, set } = useKC();
  return (
    <nav className={s.bar} aria-label="Room controls">
      <div className={s.group} role="group" aria-label="Time of day">
        {TIMES.map((t) => <button key={t} className={t === time ? s.on : undefined} aria-pressed={t === time} onClick={() => set({ time: t })}>{t}</button>)}
      </div>
      <div className={s.group} role="group" aria-label="Zoom">
        <button aria-label="Zoom out" disabled={zoom <= 2} onClick={() => set({ zoom: zoom - 1 })}>−</button>
        <span className={s.z}>{zoom}×</span>
        <button aria-label="Zoom in" disabled={zoom >= 5} onClick={() => set({ zoom: zoom + 1 })}>+</button>
      </div>
    </nav>
  );
}
