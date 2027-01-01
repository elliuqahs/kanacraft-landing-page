'use client';
import { useEffect, useRef } from 'react';
import { useKC } from '@/game/store';
import { COPY } from '@/game/i18n';
import s from './story.module.css';
import Logo from './Logo';

/** 8×8 pixel icons: '#' = ink, '+' = accent */
const ICONS: Record<string, string[]> = {
  pencil: ['......##', '.....#+#', '....#+#.', '...#+#..', '..#+#...', '.#+#....', '##.#....', '###.....'],
  code: ['........', '.#....#.', '#......#', '#..##..#', '#..##..#', '#......#', '.#....#.', '........'],
  rocket: ['...##...', '..#++#..', '..#++#..', '..####..', '.######.', '.#.##.#.', '...++...', '...+....'],
  list: ['##.#####', '........', '##.#####', '........', '##.####.', '........', '##.###..', '........'],
  card: ['########', '#......#', '########', '#......#', '#.++...#', '#......#', '########', '........'],
  bell: ['...##...', '..####..', '.######.', '.######.', '.######.', '########', '........', '...++...'],
  split: ['###..+++', '###..+++', '###..+++', '........', '........', '###..+++', '###..+++', '###..+++'],
  one: ['...##...', '..###...', '...##...', '...##...', '...##...', '...##...', '.######.', '........'],
  chat: ['.######.', '#......#', '#.+..+.#', '#......#', '.######.', '..#.....', '.#......', '........'],
  phone: ['.######.', '.#....#.', '.#.++.#.', '.#....#.', '.#....#.', '.#....#.', '.######.', '...##...'],
  mail: ['########', '##....##', '#.#..#.#', '#..##..#', '#......#', '#......#', '########', '........'],
};
const Icon = ({ n }: { n: string }) => (
  <svg viewBox="0 0 8 8" width="32" height="32" shapeRendering="crispEdges" aria-hidden="true" className={s.ico}>
    {(ICONS[n] ?? []).flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={x + '-' + y} x={x} y={y} width="1" height="1" fill={c === '#' ? 'currentColor' : '#E0A63A'} />)))}
  </svg>
);

/** The text side of the page. The section in the middle of the reading area tells the room what to frame. */
export default function Story() {
  const { lang, set } = useKC();
  const root = useRef<HTMLDivElement>(null);
  const c = COPY[lang];
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll<HTMLElement>('[data-focus]') ?? [])];
    const narrow = window.matchMedia('(max-width: 860px)').matches;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) set({ focus: e.target.getAttribute('data-focus') || null }); }, { rootMargin: narrow ? '-62% 0px -30% 0px' : '-45% 0px -45% 0px' });
    els.forEach((el) => io.observe(el));
    // scrolling the page hands the camera back to the story
    const onScroll = () => { if (useKC.getState().follow) set({ follow: false }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, [lang, set]);
  return (
    <div ref={root} className={s.text}>
      <header className={s.head}>
        <a href="#top" className={s.mark}><Logo size={34} /><span>KanaCraft</span></a>
        <button className={s.lang} onClick={() => set({ lang: lang === 'en' ? 'id' : 'en' })} aria-label={c.ui.lang}>{lang === 'en' ? 'ID' : 'EN'}</button>
      </header>
      {c.story.map((x, i) => (
        <section key={x.id} id={x.id} data-focus={x.focus ?? ''} className={s.sec}>
          {x.k && <p className={s.k}>{x.k}</p>}
          {i === 0 ? <h1>{x.h}</h1> : <h2>{x.h}</h2>}
          {x.tag && <p className={s.tag}>{x.tag}</p>}
          {x.b.map((t) => <p key={t}>{t}</p>)}
          {x.list && <ul className={s.list}>{x.list.map((l) => {
            const body = <><Icon n={l.i} /><div><strong>{l.t}</strong><span>{l.d}</span></div></>;
            return <li key={l.t}>{l.href ? <a className={s.card} href={l.href} target="_blank" rel="noopener">{body}<b aria-hidden="true">→</b></a> : body}</li>;
          })}</ul>}
          {x.keys && <dl className={s.keys}>{x.keys.map(([k, d]) => <div key={k}><dt>{k.split(' ').map((q) => <kbd key={q}>{q}</kbd>)}</dt><dd>{d}</dd></div>)}</dl>}
          {x.chips && <ul className={s.chips}>{x.chips.map((t) => <li key={t}>{t}</li>)}</ul>}
          {x.links && <p className={s.links}>{x.links.map(([t, h], j) => <a key={h} className={j ? s.ghost : s.btn} href={h} {...(h.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{t}</a>)}</p>}
        </section>
      ))}
      <footer className={s.foot}>© {new Date().getFullYear()} KanaCraft · <a href="mailto:hello@kanacraft.com">hello@kanacraft.com</a></footer>
    </div>
  );
}
