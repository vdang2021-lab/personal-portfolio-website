import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import lisbon from '../../assets/beyond-work/lisbon.jpg';
import food from '../../assets/beyond-work/food.jpg';
import friends from '../../assets/beyond-work/friends.jpg';

export function BeyondWork() {
  return (
    <section id="beyond-work" aria-labelledby="beyond-work-title" className="scroll-mt-20 border-t border-border/60 px-6 py-16 md:py-24">
      <div className="mx-auto max-w-6xl">
        <h2 id="beyond-work-title" className="text-3xl font-bold md:text-4xl">Beyond Work</h2>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
          Outside of work, I&apos;m usually lifting, looking for a good meal, or planning my next trip.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr] md:mt-8 md:gap-4">
          <img
            src={lisbon}
            alt="Sunlit stone cloister and courtyard in Lisbon"
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-lg object-cover sm:aspect-auto sm:h-52 md:h-64"
          />
          <img
            src={food}
            alt="Small dishes served in a flower-shaped wooden tray"
            loading="lazy"
            decoding="async"
            className="hidden h-52 w-full rounded-lg object-cover sm:block md:h-64"
          />
          <img
            src={friends}
            alt="Vinny and friends at the fair"
            loading="lazy"
            decoding="async"
            className="hidden h-52 w-full rounded-lg object-cover object-center sm:block md:h-64"
          />
        </div>

        <Link
          to="/interests"
          className="group mt-6 inline-flex min-h-11 items-center gap-2 rounded-sm text-base font-semibold text-accent transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          More about me
          <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}
