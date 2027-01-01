import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
export const metadata: Metadata = {
  metadataBase: new URL('https://kanacraft.com'),
  openGraph: { title: 'KanaCraft · our workshop', description: 'A small kos room in a quiet village where we build useful apps. Walk in and look around.', url: '/', siteName: 'KanaCraft', type: 'website' },
  title: 'KanaCraft · our workshop',
  description: 'KanaCraft is our workshop: a small kos room in a quiet village where we build useful apps and put what we make on the shelf.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="en" className={inter.variable}><body>{children}</body></html>);
}
