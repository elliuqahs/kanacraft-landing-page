'use client';
import { useEffect, useRef } from 'react';
import type { Engine } from '@/game/engine';

/** Mounts exactly one Pixi app; safe under React Strict Mode double-mount. */
export default function GameCanvas() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false, eng: Engine | null = null, pane: { dispose(): void } | null = null;
    import('@/game/engine').then(({ createEngine }) => createEngine(host.current!)).then((e) => { if (cancelled) e.destroy(); else eng = e; });
    if (process.env.NODE_ENV === 'development') {
      Promise.all([import('tweakpane'), import('@/game/store')]).then(([{ Pane }, { useKC }]) => {
        if (cancelled) return;
        const p = new Pane({ title: 'KanaCraft dev', expanded: false }); const s = { ...useKC.getState() };
        p.addBinding(s, 'zoom', { min: 2, max: 5, step: 1 }).on('change', (ev) => useKC.getState().set({ zoom: ev.value }));
        p.addBinding(s, 'time', { options: { auto: 'auto', dawn: 'dawn', noon: 'noon', dusk: 'dusk', night: 'night' } }).on('change', (ev) => useKC.getState().set({ time: ev.value }));
        (p.element.parentElement as HTMLElement).style.zIndex = '50';
        pane = p;
      });
    }
    return () => { cancelled = true; eng?.destroy(); pane?.dispose(); };
  }, []);
  return <div ref={host} style={{ position: 'fixed', inset: 0 }} role="application" aria-label="KanaCraft room" />;
}
