'use client';
import { useEffect, useRef } from 'react';
import { useKC } from '@/game/store';
import { COPY } from '@/game/i18n';
import s from './toolbar.module.css';

export default function InfoPanel() {
  const { panel, lang, set } = useKC();
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!panel) return; btn.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') set({ panel: null }); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [panel, set]);
  if (!panel) return null;
  const p = COPY[lang].panels[panel]; if (!p) return null;
  return (
    <div className={s.scrim} onClick={(e) => { if (e.target === e.currentTarget) set({ panel: null }); }}>
      <section className={s.panel} role="dialog" aria-modal="true" aria-labelledby="kc-pt">
        {p.tag && <p className={s.kicker}>{p.tag}</p>}
        <h2 id="kc-pt">{p.t}</h2>
        {p.b.map((t) => <p key={t}>{t}</p>)}
        <div className={s.row}>
          {p.link && <a className={s.btn} href={p.link[1]} target={p.link[1].startsWith('http') ? '_blank' : undefined} rel="noopener">{p.link[0]}</a>}
          <button ref={btn} className={s.btn + ' ' + s.ghost} onClick={() => set({ panel: null })}>{COPY[lang].ui.close}</button>
        </div>
      </section>
    </div>
  );
}
