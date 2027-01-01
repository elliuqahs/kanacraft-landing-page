'use client';
import dynamic from 'next/dynamic';
import Toolbar from './Toolbar';
import InfoPanel from './InfoPanel';
import Story from './Story';
import s from './story.module.css';

const GameCanvas = dynamic(() => import('./GameCanvas'), { ssr: false });
export default function GameClient() {
  return (
    <div className={s.page}>
      <div className={s.stage}><GameCanvas /><Toolbar /></div>
      <Story />
      <InfoPanel />
    </div>
  );
}
