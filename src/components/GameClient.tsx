'use client';
import dynamic from 'next/dynamic';
import Toolbar from './Toolbar';

const GameCanvas = dynamic(() => import('./GameCanvas'), { ssr: false });
export default function GameClient() { return (<><GameCanvas /><Toolbar /></>); }
