'use client';
import { useEffect, useRef } from 'react';
import { useKC, resolveTime } from '@/game/store';
import { COPY } from '@/game/i18n';
import s from './story.module.css';
import Logo from './Logo';
import Anim from './Anim';

/** The text side of the page, one slide per section. The slide on screen tells the room what to frame. */
export default function Story() {
  const { lang, time, set } = useKC();
  const root = useRef<HTMLDivElement>(null);
  const c = COPY[lang], t = resolveTime(time), dark = t === 'night' || t === 'dusk';
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll<HTMLElement>('[data-focus]') ?? [])];
    const narrow = window.matchMedia('(max-width: 860px)').matches;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { set({ focus: e.target.getAttribute('data-focus') || null }); e.target.classList.add(s.in); } }, { rootMargin: narrow ? '-62% 0px -30% 0px' : '-45% 0px -45% 0px' });
    els.forEach((el) => io.observe(el));
    const onScroll = () => { if (useKC.getState().follow) set({ follow: false }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, [lang, set]);
  return (
    <div ref={root} className={s.text + (dark ? ' ' + s.dark : '')}>
      <header className={s.head}>
        <a href="#top" className={s.mark}><Logo size={30} dark={dark} /><span>KanaCraft</span></a>
        <div className={s.lang} role="group" aria-label="Language">
          {(['en', 'id'] as const).map((l) => <button key={l} aria-pressed={lang === l} onClick={() => set({ lang: l })}>{l.toUpperCase()}</button>)}
        </div>
      </header>
      {c.story.map((x, i) => (
        <section key={x.id} id={x.id} data-focus={x.focus ?? ''} className={s.sec}>
          <div className={s.copy}>
            {i === 0 ? <h1>{x.h}</h1> : <h2>{x.h}</h2>}
            {x.b.map((b) => <p key={b}>{b}</p>)}
            {(x.links || x.cta) && <p className={s.links}>
              {x.cta && <button className={s.btn} onClick={() => set({ goto: x.cta![1], follow: true })}>{x.cta[0]}</button>}
              {x.links?.map(([lt, h], j) => <a key={h} className={j || x.cta ? s.ghost : s.btn} href={h}>{lt}</a>)}
            </p>}
          </div>
          <div className={s.fill}><Anim kind={x.anim} /></div>
        </section>
      ))}
      <footer className={s.foot}><span>© {new Date().getFullYear()} KanaCraft</span><a href="mailto:hello@kanacraft.com">hello@kanacraft.com</a></footer>
    </div>
  );
}
