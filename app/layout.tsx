import './globals.css';
import type { Metadata } from 'next';
import Nav from '@/components/Nav';
import AuthGate from '@/components/AuthGate';

export const metadata: Metadata = {
  title: 'GXT Journal',
  description: 'Personal GXT model trade journal and statistics'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <AuthGate>
          <Nav />
          <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
        </AuthGate>
      </body>
    </html>
  );
}
