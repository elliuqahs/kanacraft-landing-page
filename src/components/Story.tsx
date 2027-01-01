'use client';
import { useEffect, useRef, useState } from 'react';
import { useKC } from '@/game/store';
import { COPY } from '@/game/i18n';
import s from './story.module.css';
import Logo from './Logo';

/** pixel art of things in the room, taken from the same generators the room uses */
function useArt() {
  const [art, setArt] = useState<Record<string, string>>({});
  useEffect(() => {
    Promise.all([import('@/game/items'), import('@/game/sprites/objects')]).then(([{ ITEM }, { character, LOOKS }]) => {
      const out: Record<string, string> = {};
      for (const k of ['desk', 'pedestal', 'bookshelf', 'plant']) out[k] = ITEM[k].gen(0).frames[0].toCanvas().toDataURL();
      out.maker = character(LOOKS.maker).sheet.se_stand[0].toCanvas().toDataURL();
      setArt(out);
    });
  }, []);
  return art;
}

/** The text side of the page. The section in the middle of the reading area tells the room what to frame. */
export default function Story() {
  const { lang, set } = useKC();
  const root = useRef<HTMLDivElement>(null);
  const c = COPY[lang], art = useArt();
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll<HTMLElement>('[data-focus]') ?? [])];
    const narrow = window.matchMedia('(max-width: 860px)').matches;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) set({ focus: e.target.getAttribute('data-focus') || null }); }, { rootMargin: narrow ? '-62% 0px -30% 0px' : '-45% 0px -45% 0px' });
    const reveal = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add(s.in); reveal.unobserve(e.target); } }, { threshold: 0.15 });
    els.forEach((el) => { io.observe(el); reveal.observe(el); });
    // scrolling the page hands the camera back to the story
    const onScroll = () => { if (useKC.getState().follow) set({ follow: false }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); reveal.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, [lang, set]);
  return (
    <div ref={root} className={s.text}>
      <header className={s.head}>
        <a href="#top" className={s.mark}><Logo size={30} /><span>KanaCraft</span></a>
        <div className={s.lang} role="group" aria-label="Language">
          {(['en', 'id'] as const).map((l) => <button key={l} aria-pressed={lang === l} onClick={() => set({ lang: l })}>{l.toUpperCase()}</button>)}
        </div>
      </header>
      {c.story.map((x, i) => (
        <section key={x.id} id={x.id} data-focus={x.focus ?? ''} className={s.sec}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {x.art && <div className={s.art} aria-hidden="true">{art[x.art] && <img src={art[x.art]} alt="" />}</div>}
          {i === 0 ? <h1>{x.h}</h1> : <h2>{x.h}</h2>}
          {x.b.map((t) => <p key={t}>{t}</p>)}
          {x.projects && <ul className={s.projects}>{x.projects.map((p) => <li key={p.t}><a href={p.href} target="_blank" rel="noopener"><strong>{p.t}</strong><span>{p.d}</span><b aria-hidden="true">→</b></a></li>)}</ul>}
          {x.note && <p className={s.note}>{x.note}</p>}
          {x.links && <p className={s.links}>{x.links.map(([t, h], j) => <a key={h} className={j ? s.ghost : s.btn} href={h}>{t}</a>)}</p>}
        </section>
      ))}
      <footer className={s.foot}><span>© {new Date().getFullYear()} KanaCraft</span><a href="mailto:hello@kanacraft.com">hello@kanacraft.com</a></footer>
    </div>
  );
}
