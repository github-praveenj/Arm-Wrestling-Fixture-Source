import type { Metadata } from 'next';
import '../styles/globals.css';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: 'TN Arm Wrestling Fixtures',
  description: 'Offline double elimination fixture app',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gradient-to-b from-slate-100 to-slate-200 min-h-screen font-sans text-gray-800 antialiased">
        <main className="relative flex flex-col min-h-screen">
          {/* ✅ Sticky Header */}
          <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-xl shadow-sm border-b border-slate-200">
            <Header />
          </header>

          {/* ✅ Main content with fade-in */}
          <section className="flex-grow px-4 md:px-12 py-10 animate-fade-in">
            {children}
          </section>

          {/* ✅ Footer */}
          <footer className="relative border-t border-slate-200 bg-white/60 backdrop-blur-lg">
            <div className="max-w-6xl mx-auto px-6 py-6 text-center text-sm text-gray-500">
              <p className="text-xs">
                © {new Date().getFullYear()} <span className="font-semibold">The Tamil Nadu Arm Wrestling Association .</span>  All rights reserved.
              </p>
            </div>
          </footer>
        </main>
      </body>
    </html>
  );
}
