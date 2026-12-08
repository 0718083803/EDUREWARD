import type { ReactNode } from 'react';
import { Navbar, Footer } from '../components/Navbar';
import { OfflineBanner } from '../components/OfflineBanner';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <OfflineBanner />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
