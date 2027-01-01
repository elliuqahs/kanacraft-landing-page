'use client';
/** Small looping illustrations that fill each slide. Pure SVG + CSS; they hold still under reduced motion. */
import s from './anim.module.css';

const SAKUIN_U = 'M112 25V42A12 12 0 0 0 136 42V25';

export default function Anim({ kind }: { kind: string }) {
  if (kind === 'terminal') return (
    <div className={s.term} aria-hidden="true">
      <div className={s.bar}><i /><i /><i /></div>
      <p className={s.l1}><b>$</b> make something useful</p>
      <p className={s.l2}><b>›</b> sketch · design · code</p>
      <p className={s.l3}><b>✓</b> ready<span className={s.caret} /></p>
    </div>
  );
  if (kind === 'kmp') return (
    <div className={s.kmp} aria-hidden="true">
      <div className={s.code}>
        <div className={s.tabs}><i /><i /><i /><b>commonMain</b></div>
        <p><em>expect</em> <u>class</u> Platform()</p>
        <p><u>fun</u> <strong>greet</strong>() =</p>
        <p>  <q>&quot;Hi from ${'{'}Platform(){'}'}&quot;</q></p>
        <p className={s.dim}>{'// written once'}</p>
      </div>
      <div className={s.phone}>
        <div className={s.scr}>
          <span className={s.punch} /><span className={s.island} />
          <div className={s.status}><i /><i /></div>
          <i className={s.title} />
          <div className={s.hero}><i /><i /></div>
          <div className={s.list}>{[0, 1, 2].map((n) => <p key={n}><i /><i /></p>)}</div>
          <span className={s.nav3}><i /><i /><i /></span><span className={s.home} />
        </div>
        <p className={s.os}><span>Android</span><span>iOS</span></p>
      </div>
      <div className={s.pkg}><svg viewBox="0 0 32 32" width="30" height="30"><path d="M16 4l11 6-11 6-11-6z" fill="#6FD8C6" /><path d="M5 16l11 6 11-6" fill="none" stroke="#B6F5EA" strokeWidth="2.5" strokeLinejoin="round" /><path d="M5 22l11 6 11-6" fill="none" stroke="#2FA596" strokeWidth="2.5" strokeLinejoin="round" /></svg><b>KMP library</b></div>
      <span className={s.chipA}>androidMain</span><span className={s.chipB}>iosMain</span>
    </div>
  );
  if (kind === 'shelf') return (
    <div className={s.shelf} aria-hidden="true">
      {[0, 1, 2].map((r) => (
        <div key={r} className={s.plank}>
          {r === 1 ? (
            <span className={s.app}>
              <svg viewBox="100 0 48 64" width="56" height="56"><rect x="100" y="0" width="48" height="64" rx="12" fill="#E3F5F1" /><rect x="116" y="6" width="16" height="26" rx="3.5" transform="rotate(-10 124 19)" fill="#006A60" className={s.card} /><path d={SAKUIN_U} fill="none" stroke="#00201C" strokeWidth="9" strokeLinecap="round" /></svg>
              <i className={s.spark} />
            </span>
          ) : <span className={s.slot} />}
          <span className={s.slot} />
        </div>
      ))}
    </div>
  );
  if (kind === 'checks') return (
    <div className={s.checks} aria-hidden="true">
      {[0, 1, 2].map((n) => (
        <div key={n} className={s.row} style={{ animationDelay: `${n * 0.6}s` }}>
          <svg viewBox="0 0 24 24" width="26" height="26"><rect x="2" y="2" width="20" height="20" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M7 12l3.5 3.5L17 9" fill="none" stroke="#2FA596" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ animationDelay: `${n * 0.6}s` }} /></svg>
          <i style={{ width: `${70 - n * 14}%` }} />
        </div>
      ))}
    </div>
  );
  if (kind === 'keys') return (
    <div className={s.keys} aria-hidden="true">
      <div className={s.pad}>{['W', 'A', 'S', 'D'].map((k, i) => <kbd key={k} className={s['k' + k]} style={{ animationDelay: `${i * 0.5}s` }}>{k}</kbd>)}</div>
      <kbd className={s.kE}>E</kbd>
      <span className={s.click}><svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 3l14 8-6 1.5L10 19z" fill="currentColor" /></svg><i /></span>
    </div>
  );
  return (
    <div className={s.mail} aria-hidden="true">
      <svg viewBox="0 0 320 200" width="100%" height="100%">
        <path className={s.trail} d="M20 170C80 60 180 200 250 80" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 8" opacity=".35" />
        <g className={s.plane}><path d="M0 0L28 10 0 20 6 10z" fill="currentColor" /><path d="M6 10L28 10" stroke="#E0A63A" strokeWidth="2" /></g>
        <g transform="translate(236 40)"><rect width="64" height="44" rx="4" fill="#F8F6F0" stroke="currentColor" strokeWidth="2" /><path d="M2 4l30 22L62 4" fill="none" stroke="currentColor" strokeWidth="2" /></g>
      </svg>
    </div>
  );
}
