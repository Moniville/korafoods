import { ArrowRight, Flame, Heart, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { KoraImage } from '../../components/shared/KoraImage';
import { Reveal, StaggerGrid, StaggerItem } from '../../components/shared/MotionPrimitives';

export function AboutPage() {
  return (
    <div className="flex flex-col">
      {/* Story Split Hero */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <Reveal className="lg:col-span-6 flex flex-col gap-5">
            <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
              Our Story · Port Harcourt, Rivers State
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-on-surface leading-tight">
              A taste of Africa. A place for everyone.
            </h1>
            <p className="font-body text-base text-on-surface-variant leading-relaxed">
              KORA began with a simple conviction: good food brings us together. Built in
              Port Harcourt, our kitchen honours the richness of Nigerian and West African
              cooking, from smoky firewood rice and coastal Rivers seafood to slow-simmered soups and
              shared party platters, presented with warmth, clarity, and contemporary care.
            </p>
            <p className="font-body text-base text-on-surface-variant leading-relaxed">
              Whether you are ordering an everyday weekday lunch bowl or trusting us with a
              150-guest wedding reception, every dish leaves our pass with the same standard of
              ingredient honesty and hospitality.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/menu"
                className="min-h-[44px] px-6 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success"
              >
                <span>Explore the Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/catering"
                className="min-h-[44px] px-6 py-2.5 border border-outline-variant bg-surface-container-lowest rounded-lg font-label text-sm font-medium inline-flex items-center hover:border-primary"
              >
                Our Catering Craft
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-outline-variant aspect-[4/3] bg-surface-container group">
              <KoraImage
                src="/src/assets/images/kora_heritage_ofada_1795780991465.jpg"
                alt="KORA Heritage Ofada Rice & Ayamase prepared with locust beans and assorted meats"
                className="transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Three Pillars of Hospitality */}
      <section className="bg-surface-container-low border-y border-outline-variant py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          <div className="max-w-2xl mb-8">
            <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
              How We Cook &amp; Serve
            </span>
            <h2 className="font-headline text-3xl font-semibold text-on-surface mt-1">
              Three Pillars of KORA Hospitality
            </h2>
          </div>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StaggerItem>
              <motion.div
                whileHover={{ y: -3 }}
                transition={{ duration: 0.25 }}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-3 h-full hover:shadow-md transition-shadow"
              >
                <Flame className="w-6 h-6 text-secondary" aria-hidden="true" />
                <h3 className="font-headline text-xl font-semibold text-on-surface">
                  Rooted in Nigerian Craft
                </h3>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  We roast spices in-house, source fresh crayfish, snails, and croaker from coastal
                  Rivers markets, and respect slow cooking techniques without shortcuts.
                </p>
              </motion.div>
            </StaggerItem>

            <StaggerItem>
              <motion.div
                whileHover={{ y: -3 }}
                transition={{ duration: 0.25 }}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-3 h-full hover:shadow-md transition-shadow"
              >
                <Users className="w-6 h-6 text-primary" aria-hidden="true" />
                <h3 className="font-headline text-xl font-semibold text-on-surface">
                  Accessible &amp; Welcoming
                </h3>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  Designed for solo lunches, family dinners, and grand events alike, with transparent
                  Naira pricing, portion flexibility, and clear allergen guidance.
                </p>
              </motion.div>
            </StaggerItem>

            <StaggerItem>
              <motion.div
                whileHover={{ y: -3 }}
                transition={{ duration: 0.25 }}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-3 h-full hover:shadow-md transition-shadow"
              >
                <Heart className="w-6 h-6 text-secondary" aria-hidden="true" />
                <h3 className="font-headline text-xl font-semibold text-on-surface">
                  Made to Gather Around
                </h3>
                <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                  From Party Trays to full-service wedding banquets, KORA brings contemporary clarity
                  to the timeless warmth of shared African meals.
                </p>
              </motion.div>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>
    </div>
  );
}
