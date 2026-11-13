import type { Metadata, Viewport } from 'next';
import './globals.css';
import './refinement.css';
export const metadata: Metadata = {
  title: 'Cadence — Find your daily rhythm',
  description: 'Find your daily rhythm. Track your food, movement, weight and everyday goals with Cadence.',
  manifest: '/manifest.webmanifest',
  other: { 'form-app-shell': 'local-v2' },
  appleWebApp: { capable: true, title: 'Cadence', statusBarStyle: 'default' },
  icons: { icon: '/favicon.svg', apple: '/icon-192.png' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f7f9f7' };
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>}
