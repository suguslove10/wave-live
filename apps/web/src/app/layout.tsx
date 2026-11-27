import './globals.css';
import type { Metadata } from 'next';
import { QueryProvider } from '@/components/providers/QueryProvider';
import { AuthProvider } from '@/lib/auth-context';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PlayerBar } from '@/components/player/PlayerBar';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: 'WaveLive — Live Music Broadcasting & Streaming',
  description: 'Listen to live DJ sets, music performances, request tracks, and chat in real-time.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen flex flex-col bg-surface-base text-gray-100 pb-24">
        <QueryProvider>
          <AuthProvider>
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  background: '#161c2e',
                  color: '#fff',
                  border: '1px solid #232b42',
                },
              }}
            />
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <PlayerBar />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
