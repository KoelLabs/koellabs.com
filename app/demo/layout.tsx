import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Header from '@/components/ui/header';
import Footer from '@/components/sections/footer';
import StripePattern from '@/components/stripe-pattern';

// Demos are public by direct link. Keep them out of site navigation and both XML sitemaps.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

function Divider() {
  return (
    <div className="flex h-[50px] w-full items-start justify-center overflow-hidden border-y bg-neutral-50">
      <StripePattern />
    </div>
  );
}

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative bg-white text-black">
      <div className="sticky top-0 z-[9999] mx-auto w-full">
        <Header />
      </div>
      <Divider />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">{children}</main>
      <Divider />
      <Footer />
    </div>
  );
}
