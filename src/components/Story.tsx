'use client';
import { useEffect, useRef } from 'react';
import { useKC } from '@/game/store';
import { COPY } from '@/game/i18n';
import s from './story.module.css';

/** The text side of the page. The section in the middle of the reading area tells the room what to frame. */
export default function Story() {
  const { lang, set } = useKC();
  const root = useRef<HTMLDivElement>(null);
  const story = COPY[lang].story;
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll<HTMLElement>('[data-focus]') ?? [])];
    const narrow = window.matchMedia('(max-width: 860px)').matches;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) set({ focus: e.target.getAttribute('data-focus') || null }); }, { rootMargin: narrow ? '-62% 0px -30% 0px' : '-45% 0px -45% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [lang, set]);
  return (
    <div ref={root} className={s.text}>
      {story.map((x, i) => (
        <section key={x.id} id={x.id} data-focus={x.focus ?? ''} className={s.sec}>
          {x.k && <p className={s.k}>{x.k}</p>}
          {i === 0 ? <h1>{x.h}</h1> : <h2>{x.h}</h2>}
          {x.b.map((t) => <p key={t}>{t}</p>)}
          {x.link && <a className={s.btn} href={x.link[1]} {...(x.link[1].startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{x.link[0]}</a>}
        </section>
      ))}
      <footer className={s.foot}>© KanaCraft</footer>
    </div>
  );
}
