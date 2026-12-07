import { DesktopOnly } from '@/components/layout/desktop-only';
import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import { Providers } from '@/components/providers/providers';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const space = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SoulSync — Find your frequency',
  description: 'Different souls. Same frequencies. Discover your musical soulmates.',
  applicationName: 'SoulSync',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${space.variable}`}>
      <body>
        <Providers><DesktopOnly />
          <div className="ss-desktop-app">
            {children}
          </div></Providers>
      </body>
    </html>
  );
}