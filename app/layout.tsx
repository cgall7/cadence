import type { Metadata, Viewport } from 'next';
import './globals.css';
import './refinement.css';
export const metadata: Metadata = {
  title: 'Cadence — Find your daily rhythm',
  description: 'Keep a daily rule of life through the liturgical seasons.',
  manifest: '/manifest.webmanifest',
  other: { 'form-app-shell': 'local-v2' },
  appleWebApp: { capable: true, title: 'Cadence', statusBarStyle: 'default' },
  icons: { icon: '/favicon.svg', apple: '/icon-192.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#261d30' };
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
