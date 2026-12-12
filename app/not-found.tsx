import Link from 'next/link';
import { Button } from '@/components/ui/base/button';
import Header from '@/components/ui/header';
import Footer from '@/components/sections/footer';
import StripePattern from '@/components/stripe-pattern';
import SiteImage from '@/components/site-image';

export default function NotFound() {
  return (
    <div className="relative">
      <div className="sticky top-0 z-[9999] mx-auto w-full">
        <Header />
      </div>

      <div className="flex h-[50px] w-full items-start justify-center overflow-hidden border-y bg-neutral-50">
        <StripePattern />
      </div>

      <main className="relative overflow-hidden min-h-[75vh] flex justify-center items-center">
        <div className="absolute inset-x-0 -top-20 z-[0] h-[500px] bg-gradient-to-b from-white via-white via-10% to-transparent" />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[-1] mx-auto flex justify-between opacity-25 sm:opacity-100 lg:max-w-[1264px]"
        >
          <div className="h-full w-px bg-gradient-to-b from-white via-neutral-200 via-30% to-neutral-200" />
          <div className="h-full w-px bg-gradient-to-b from-white via-neutral-200 via-30% to-neutral-200" />
        </div>

        {/* Home-page art cards stacked down each side on wide screens. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden xl:block">
          {[
            { image: '/images/card-one.svg', place: '-top-6 -left-14 w-72 -rotate-[8deg]' },
            { image: '/images/card-two.svg', place: 'top-[34%] left-[3%] w-64 rotate-[5deg]' },
            { image: '/images/card-three.svg', place: '-bottom-10 -left-10 w-72 -rotate-[4deg]' },
            { image: '/images/card-three.svg', place: '-top-10 -right-10 w-72 rotate-[6deg]' },
            { image: '/images/card-one.svg', place: 'top-[32%] right-[3%] w-64 -rotate-[5deg]' },
            { image: '/images/card-two.svg', place: '-bottom-6 -right-14 w-72 rotate-[8deg]' },
          ].map(card => (
            <div
              key={card.place}
              className={`absolute rounded-3xl border border-neutral-200 bg-white p-2 shadow-sm ${card.place}`}
            >
              <div className="aspect-square overflow-hidden rounded-2xl border border-neutral-200">
                <SiteImage
                  src={card.image}
                  alt=""
                  sizes="288px"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ))}
        </div>

        <section
          aria-labelledby="not-found-heading"
          className="relative z-10 mx-auto max-w-3xl px-4 pt-32 pb-24 text-center sm:pt-40 sm:pb-32"
        >
          <p className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-sm/6 text-neutral-600">
            404
          </p>
          <h1
            id="not-found-heading"
            className="mt-6 text-4xl font-semibold tracking-tighter text-balance text-gray-950 sm:text-6xl"
          >
            Page Not Found
          </h1>
          <p className="mx-auto mt-6 max-w-md leading-7 text-neutral-600 sm:text-lg sm:leading-8 text-balance">
            The page you are looking for either doesn’t exist or has been moved.
          </p>
          <div className="mt-6 flex w-full flex-col items-center justify-center gap-2 sm:flex-row">
            <Link href="/contact" className="w-full sm:w-auto">
              <Button
                variant="outline"
                className="w-full transition-all duration-50 active:scale-[97%] sm:w-auto"
              >
                Contact us
              </Button>
            </Link>
            <Link href="/" className="w-full sm:w-auto">
              <Button className="w-full transition-all duration-50 active:scale-[97%] sm:w-auto">
                Back to home
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <div className="flex h-[50px] w-full items-start justify-center overflow-hidden border-y bg-neutral-50">
        <StripePattern />
      </div>
      <Footer />
    </div>
  );
}
