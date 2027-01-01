'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useKC, bus, type TimeMode, type Mode } from '@/game/store';
import { COPY } from '@/game/i18n';
import { ITEMS, CATS, type Category } from '@/game/items';
import s from './toolbar.module.css';

const I = {
  look: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  build: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6',
  erase: 'M4 15l9-9 6 6-9 9H6zM13 21h8',
  undo: 'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',
  redo: 'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',
  time: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
  sound: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6',
  shot: 'M4 7h4l2-3h4l2 3h4v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};
const Ico = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const TIMES: TimeMode[] = ['auto', 'dawn', 'noon', 'dusk', 'night'];

function useThumbs() {
  return useMemo(() => {
    if (typeof document === 'undefined') return {} as Record<string, string>;
    const out: Record<string, string> = {};
    for (const it of ITEMS) for (let v = 0; v < it.variants; v++) out[it.key + ':' + v] = it.gen(v).frames[0].toCanvas().toDataURL();
    return out;
  }, []);
}

export default function Toolbar() {
  const { mode, time, lang, muted, pick, panel, hint, toast, canUndo, canRedo, zoom, set } = useKC();
  const u = COPY[lang].ui;
  const [pop, setPop] = useState<null | 'time' | 'more'>(null);
  const [cat, setCat] = useState<Category>('furniture');
  const thumbs = useThumbs();
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const modeBtn = (m: Mode, d: string, label: string) => (
    <button className={mode === m ? s.on : undefined} aria-pressed={mode === m} onClick={() => { set({ mode: m, pick: null }); setPop(null); }} title={label} aria-label={label}><Ico d={d} /><span className={s.lb}>{label}</span></button>
  );
  return (
    <>
      {hint && !panel && <p className={s.hint} role="status">{toast ?? hint}</p>}
      {mode === 'build' && (
        <section className={s.inv} aria-label={u.build}>
          <div className={s.tabs} role="tablist">{CATS.map((c) => <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? s.on : undefined} onClick={() => setCat(c)}>{COPY[lang].cats[c]}</button>)}</div>
          <div className={s.grid}>
            {ITEMS.filter((i) => i.cat === cat && !i.unique).map((i) => {
              const v = pick?.key === i.key ? pick.v : 0, on = pick?.key === i.key;
              return <button key={i.key} className={on ? s.on : undefined} aria-pressed={on} onClick={() => set({ pick: on ? null : { key: i.key, v: 0 } })} title={i.name[lang]}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumbs[i.key + ':' + v]} alt="" />
                <span>{i.name[lang]}</span>
              </button>;
            })}
          </div>
        </section>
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
          <button role="menuitem" onClick={() => { bus.send({ type: 'export' }); setPop(null); }}>{u.export}</button>
          <button role="menuitem" onClick={() => file.current?.click()}>{u.import}</button>
          <button role="menuitem" onClick={() => { bus.send({ type: 'reset' }); setPop(null); }}>{u.reset}</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) bus.send({ type: 'import', json: await f.text() }); e.target.value = ''; setPop(null); }} />
        </div>
      )}
      <nav className={s.bar} aria-label="Room">
        <div className={s.group}>{modeBtn('look', I.look, u.look)}{modeBtn('build', I.build, u.build)}{modeBtn('erase', I.erase, u.erase)}</div>
        <div className={s.group}>
          <button aria-label={u.undo} title={u.undo} disabled={!canUndo} onClick={() => bus.send({ type: 'undo' })}><Ico d={I.undo} /></button>
          <button aria-label={u.redo} title={u.redo} disabled={!canRedo} onClick={() => bus.send({ type: 'redo' })}><Ico d={I.redo} /></button>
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
