import type { Metadata, Viewport } from 'next';
import './globals.css';
import './refinement.css';
export const metadata: Metadata = {
  title: 'Cadence — Live the Catholic year',
  description: 'Live the fasts and feasts of the Catholic year. Cadence gives you a prayer practice and a movement commitment each season to help you grow closer to Christ.',
  manifest: '/manifest.webmanifest',
  other: { 'form-app-shell': 'local-v2' },
  appleWebApp: { capable: true, title: 'Cadence', statusBarStyle: 'default' },
  icons: { icon: '/favicon.svg', apple: '/icon-192.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#261d30' };
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
