import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from 'sonner';
import { MobileNav } from '@/components/navigation/mobile-nav';
import { PWAInstallPrompt } from '@/components/pwa/install-prompt';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'PHR — Meu Prontuário de Saúde',
  description: 'Seus documentos de saúde organizados, seguros e sempre com você.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'PHR Saúde',
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className={`${inter.className} antialiased`}>
        <div className="flex min-h-[100dvh] flex-col">
          <main className="flex-1 pb-16 md:pb-0">{children}</main>
          <MobileNav />
        </div>
        <PWAInstallPrompt />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
