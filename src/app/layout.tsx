import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
export const metadata: Metadata = {
  title: 'KanaCraft · our workshop',
  description: 'KanaCraft is our workshop: a small room in the city where we build useful apps and put what we make on the shelf.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="en" className={inter.variable}><body>{children}</body></html>);
}
