import type { Metadata } from 'next';
import { DotGothic16, Zen_Kaku_Gothic_New } from 'next/font/google';
import './globals.css';

const pixel = DotGothic16({ weight: '400', subsets: ['latin'], variable: '--font-pixel' });
const body = Zen_Kaku_Gothic_New({ weight: ['400', '500', '700'], subsets: ['latin'], variable: '--font-body' });
export const metadata: Metadata = {
  metadataBase: new URL('https://kanacraft.com'),
  openGraph: { title: 'KanaCraft', description: 'A small room where we make apps. Walk in and look around.', url: '/', siteName: 'KanaCraft', type: 'website' },
  title: 'KanaCraft',
  description: 'KanaCraft is a small workshop that makes apps for phones. This is our room: walk in and look around.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="en" className={`${pixel.variable} ${body.variable}`}><body>{children}</body></html>);
}
