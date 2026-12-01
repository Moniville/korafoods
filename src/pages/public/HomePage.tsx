import { ArrowRight, CalendarDays, ChefHat, Clock, MapPin, MessageCircle, Quote, Sparkles, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { DishCard } from '../../components/shared/DishCard';
import { KoraImage } from '../../components/shared/KoraImage';
import { GentleFloat, Reveal, StaggerGrid, StaggerItem } from '../../components/shared/MotionPrimitives';
import { useMenuQuery, usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export function HomePage() {
  const { data: menuData, isLoading: menuLoading } = useMenuQuery();
  const { data: settingsData } = usePublicSettingsQuery();

  const products = menuData?.products ?? [];
  const categories = menuData?.categories ?? [];
  const settings = settingsData?.settings;
  const testimonials = settingsData?.testimonials ?? [];

  const signatureDishes = products.filter((p) => p.is_signature).slice(0, 3);
  const featuredDishes = products
    .filter((p) => p.is_featured && !signatureDishes.some((s) => s.id === p.id))
    .slice(0, 3);

  const heroImage =
    signatureDishes[0]?.image_url ||
    '/src/assets/images/kora_hero_jollof_1795780992392.jpg';

  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsapp_number ?? '2348005672026',
    'Hello KORA Kitchen, I would like to place an order or enquire about your menu.'
  );

  return (
    <div className="flex flex-col">
      {/* Asymmetrical Split Hero */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <Reveal className="lg:col-span-6 flex flex-col gap-5" yOffset={20}>
            <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
              Port Harcourt · Everyday Dining &amp; Event Catering
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold text-on-surface leading-[1.08] tracking-tight">
              {settings?.tagline ?? 'A taste of Africa. A place for everyone.'}
            </h1>
            <p className="font-body text-base sm:text-lg text-on-surface-variant leading-relaxed max-w-xl">
              {settings?.supporting_message ?? 'Good food brings us together.'}{' '}
              From smoky firewood Jollof and Rivers coastal seafood soups to curated
              corporate and celebration catering across Port Harcourt.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/menu"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success transition-colors shadow-sm"
                >
                  <span>Order Everyday Meals</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/catering"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 bg-surface-container-lowest text-primary border border-primary rounded-lg font-label text-sm font-medium hover:bg-primary-container transition-colors"
                >
                  <span>Explore Event Catering</span>
                </Link>
              </motion.div>
            </div>

            <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-body text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                GRA Phase 2, Port Harcourt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
                {settings?.opening_hours ?? 'Mon – Sun: 10:00 AM – 10:00 PM'}
              </span>
            </div>
          </Reveal>

          <Reveal className="lg:col-span-6" delay={0.1} yOffset={24}>
            <div className="group relative rounded-2xl overflow-hidden border border-outline-variant aspect-[4/3] lg:aspect-[5/4] bg-surface-container">
              <KoraImage
                src={heroImage}
                alt="Signature KORA Smoky Party Jollof with grilled suya chicken and sweet dodo"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto max-w-xs">
                <GentleFloat>
                  <div className="bg-surface-container-lowest/95 border border-outline-variant rounded-xl px-4 py-3 shadow-sm">
                    <p className="font-label text-xs font-medium text-secondary">Kitchen Signature</p>
                    <p className="font-title text-sm font-semibold text-on-surface mt-0.5">
                      Smoky Party Jollof &amp; Coastal Bowls
                    </p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5">
                      Prepared fresh daily · Delivery or pickup
                    </p>
                  </div>
                </GentleFloat>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Popular Categories Strip */}
      <section className="bg-surface-container-low border-y border-outline-variant py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface">
                Browse by Kitchen Category
              </h2>
              <p className="font-body text-sm text-on-surface-variant mt-1">
                Eight thoughtfully curated chapters of everyday Nigerian and African hospitality.
              </p>
            </div>
            <Link
              to="/menu"
              className="font-label text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>View full menu</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </Reveal>

          <StaggerGrid className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {categories.map((cat) => (
              <StaggerItem key={cat.id}>
                <motion.div whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }} className="h-full">
                  <Link
                    to={`/menu?category=${encodeURIComponent(cat.slug)}`}
                    className="h-full bg-surface-container-lowest border border-outline-variant rounded-xl p-4 hover:border-primary transition-colors flex flex-col justify-between gap-2"
                  >
                    <span className="font-title text-sm font-semibold text-on-surface">
                      {cat.name}
                    </span>
                    <span className="font-body text-xs text-on-surface-variant line-clamp-2">
                      {cat.description}
                    </span>
                  </Link>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* Signature Selections */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 py-12 lg:py-16">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
              House Icons
            </span>
            <h2 className="font-headline text-3xl font-semibold text-on-surface mt-1">
              KORA Signature Meals
            </h2>
          </div>
          <Link
            to="/menu"
            className="font-label text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5"
          >
            <span>Explore all dishes</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </Reveal>

        {menuLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-surface-container animate-pulse border border-outline-variant"
              />
            ))}
          </div>
        ) : (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {signatureDishes.map((dish) => (
              <StaggerItem key={dish.id}>
                <DishCard product={dish} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}

        {featuredDishes.length > 0 && (
          <div className="mt-12 pt-10 border-t border-outline-variant">
            <Reveal className="flex items-center justify-between mb-6">
              <h3 className="font-headline text-2xl font-semibold text-on-surface">
                Featured Everyday Favourites
              </h3>
              <Link to="/menu" className="font-label text-sm font-medium text-primary hover:underline">
                See all
              </Link>
            </Reveal>
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredDishes.map((dish) => (
                <StaggerItem key={dish.id}>
                  <DishCard product={dish} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        )}
      </section>

      {/* Catering Contrast Section */}
      <section className="bg-deep-forest-green text-soft-cream py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <Reveal className="lg:col-span-6 flex flex-col gap-5">
            <span className="font-label text-xs font-medium uppercase tracking-widest text-muted-gold">
              KORA Event &amp; Corporate Catering
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-soft-cream">
              Thoughtful African hospitality for your table, boardroom, or celebration.
            </h2>
            <p className="font-body text-sm sm:text-base text-soft-cream/85 leading-relaxed">
              From executive boardroom lunches for 15 guests to full wedding banquets
              for 150+ guests across Port Harcourt, our catering team delivers punctual
              service, chafing presentation, and bespoke tasting quotations.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="border border-soft-cream/20 rounded-xl p-3.5 transition-colors hover:border-warm-terracotta/60">
                <p className="font-title text-sm font-semibold text-warm-terracotta">Intimate</p>
                <p className="font-body text-xs text-soft-cream/80 mt-0.5">10 – 25 guests</p>
              </div>
              <div className="border border-soft-cream/20 rounded-xl p-3.5 transition-colors hover:border-warm-terracotta/60">
                <p className="font-title text-sm font-semibold text-warm-terracotta">Gathering</p>
                <p className="font-body text-xs text-soft-cream/80 mt-0.5">26 – 75 guests</p>
              </div>
              <div className="border border-soft-cream/20 rounded-xl p-3.5 transition-colors hover:border-warm-terracotta/60">
                <p className="font-title text-sm font-semibold text-warm-terracotta">Grand Event</p>
                <p className="font-body text-xs text-soft-cream/80 mt-0.5">76 – 150+ guests</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/catering/enquiry"
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 bg-warm-terracotta text-on-warm-terracotta rounded-lg font-label text-sm font-semibold hover:opacity-95 transition-opacity"
                >
                  <CalendarDays className="w-4 h-4" aria-hidden="true" />
                  <span>Request a Catering Quote</span>
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/catering"
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 border border-soft-cream/40 text-soft-cream rounded-lg font-label text-sm font-medium hover:bg-soft-cream/10 transition-colors"
                >
                  <span>View Catering Packages</span>
                </Link>
              </motion.div>
            </div>
          </Reveal>

          <Reveal className="lg:col-span-6" delay={0.12}>
            <div className="group rounded-2xl overflow-hidden border border-soft-cream/20 aspect-[16/10] bg-charcoal">
              <KoraImage
                src="/src/assets/images/kora_catering_spread_1795780992808.jpg"
                alt="KORA Catering chafing spread with jollof rice, small chops, grilled meats and salads"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Brand Pillars & Guest Testimonials */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 py-12 lg:py-16">
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-12 border-b border-outline-variant">
          <StaggerItem>
            <div className="flex gap-3.5 items-start">
              <ChefHat className="w-6 h-6 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-title text-base font-semibold text-on-surface">
                  Rooted in Craft
                </h3>
                <p className="font-body text-sm text-on-surface-variant mt-1 leading-relaxed">
                  Authentic spice blends, fresh Rivers seafood, and heritage grains cooked daily in Port Harcourt.
                </p>
              </div>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="flex gap-3.5 items-start">
              <Utensils className="w-6 h-6 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-title text-base font-semibold text-on-surface">
                  Flexible Portions &amp; Payments
                </h3>
                <p className="font-body text-sm text-on-surface-variant mt-1 leading-relaxed">
                  Order single bowls, family packs, or party trays with full payment, deposit, or pay-on-delivery options.
                </p>
              </div>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="flex gap-3.5 items-start">
              <Sparkles className="w-6 h-6 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-title text-base font-semibold text-on-surface">
                  Consistent Quality
                </h3>
                <p className="font-body text-sm text-on-surface-variant mt-1 leading-relaxed">
                  Clear ingredient notes, live order tracking, and direct WhatsApp hospitality support.
                </p>
              </div>
            </div>
          </StaggerItem>
        </StaggerGrid>

        <div className="pt-12">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
                Guest Voices
              </span>
              <h2 className="font-headline text-3xl font-semibold text-on-surface mt-1">
                Around the KORA Table
              </h2>
            </div>
            <Link to="/about" className="font-label text-sm font-medium text-primary hover:underline">
              Read our story
            </Link>
          </Reveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((item) => (
              <StaggerItem key={item.id}>
                <motion.blockquote
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2 }}
                  className="h-full bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <Quote className="w-5 h-5 text-warm-terracotta mb-3" aria-hidden="true" />
                    <p className="font-body text-sm text-on-surface leading-relaxed">
                      “{item.quote}”
                    </p>
                  </div>
                  <footer className="pt-3 border-t border-outline-variant/60">
                    <p className="font-title text-sm font-semibold text-on-surface">
                      {item.author_name}
                    </p>
                    <p className="font-body text-xs text-on-surface-variant">
                      {item.author_role}
                    </p>
                  </footer>
                </motion.blockquote>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>

        {/* Contact / Order CTA Strip */}
        <Reveal className="mt-12 bg-surface-container-low border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h3 className="font-headline text-2xl font-semibold text-on-surface">
              Ready to eat or planning an event?
            </h3>
            <p className="font-body text-sm text-on-surface-variant mt-1">
              {settings?.address ?? '14 Tombia Extension, GRA Phase 2, Port Harcourt'} ·{' '}
              {settings?.opening_hours ?? 'Mon – Sun: 10:00 AM – 10:00 PM'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/menu"
                className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center justify-center hover:bg-success"
              >
                Order Now
              </Link>
            </motion.div>
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 py-2.5 bg-surface-container-lowest border border-outline-variant text-on-surface rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:border-primary"
              >
                <MessageCircle className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </motion.div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
