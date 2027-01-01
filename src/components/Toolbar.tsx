'use client';
import { useEffect, useState } from 'react';
import { useKC, bus, type TimeMode } from '@/game/store';
import { COPY } from '@/game/i18n';
import s from './toolbar.module.css';

const I = {
  sakuin: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  time: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
  sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6',
  shot: 'M4 7h4l2-3h4l2 3h4v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};
const Ico = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const TIMES: TimeMode[] = ['auto', 'dawn', 'noon', 'dusk', 'night'];

export default function Toolbar() {
  const { time, lang, muted, panel, near, touch, used, zoom, set } = useKC();
  const c = COPY[lang], u = c.ui;
  const [pop, setPop] = useState<null | 'time' | 'more'>(null);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const go = (p: string) => { setPop(null); set({ goto: p, used: true }); };
  return (
    <>
      {!used && !panel && <p className={s.hint} role="status">{touch ? u.walkTouch : u.walk}</p>}
      {near && !panel && (
        <button className={s.near} onClick={() => go(near)}>
          {!touch && <kbd>{u.key}</kbd>}{u.near}: {c.panels[near]?.t}
        </button>
      )}
      {pop === 'time' && (
        <div className={s.pop} role="dialog" aria-label={u.time}>
          <div className={s.group}>{TIMES.map((t) => <button key={t} className={t === time ? s.on : undefined} aria-pressed={t === time} onClick={() => set({ time: t })}>{t}</button>)}</div>
          <div className={s.group}><button aria-label="−" disabled={zoom <= 2} onClick={() => set({ zoom: zoom - 1 })}>−</button><span className={s.z}>{zoom}×</span><button aria-label="+" disabled={zoom >= 5} onClick={() => set({ zoom: zoom + 1 })}>+</button></div>
        </div>
      )}
      {pop === 'more' && (
        <div className={s.pop + ' ' + s.menu} role="menu">
          <button role="menuitem" onClick={() => { set({ lang: lang === 'en' ? 'id' : 'en' }); setPop(null); }}>{u.lang}</button>
        </div>
      )}
      <nav className={s.bar} aria-label="Room">
        <div className={s.group}>
          <button onClick={() => go('sakuin')} title={u.sakuin}><Ico d={I.sakuin} /><span className={s.lb}>{u.sakuin}</span></button>
          <button onClick={() => go('board')} title={u.contact}><Ico d={I.mail} /><span className={s.lb}>{u.contact}</span></button>
        </div>
        <div className={s.group}>
          <button aria-label={u.time} title={u.time} aria-expanded={pop === 'time'} className={pop === 'time' ? s.on : undefined} onClick={() => setPop(pop === 'time' ? null : 'time')}><Ico d={I.time} /></button>
          <button aria-label={u.sound} title={u.sound} aria-pressed={!muted} onClick={() => set({ muted: !muted })}><Ico d={muted ? I.mute : I.sound} /></button>
          <button aria-label={u.shot} title={u.shot} onClick={() => bus.send({ type: 'shot' })}><Ico d={I.shot} /></button>
          <button aria-label={u.more} title={u.more} aria-expanded={pop === 'more'} className={pop === 'more' ? s.on : undefined} onClick={() => setPop(pop === 'more' ? null : 'more')}><Ico d={I.more} /></button>
        </div>
      </nav>
    </>
  );
}
