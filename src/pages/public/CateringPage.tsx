import { ArrowRight, Briefcase, CalendarDays, HeartHandshake, MessageCircle, PartyPopper, Users, Utensils } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { KoraImage } from '../../components/shared/KoraImage';
import { Reveal, StaggerGrid, StaggerItem } from '../../components/shared/MotionPrimitives';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { buildCateringWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';

const CATERING_PACKAGES = [
  {
    type: 'Corporate Catering',
    Icon: Briefcase,
    summary:
      'Punctual boxed executive lunches, buffet warmers, and conference refreshments tailored for Port Harcourt teams.',
    highlights: ['Boardroom lunch boxes', 'Hot chafing buffet service', 'Dedicated setup & pack-down'],
  },
  {
    type: 'Celebration Catering',
    Icon: PartyPopper,
    summary:
      'Birthdays, housewarmings, thanksgiving dinners, and family milestones anchored around smoky Jollof, grills, and small chops.',
    highlights: ['Live suya & grill station option', 'Small chops starter platters', 'Customisable soup & swallow bars'],
  },
  {
    type: 'Weddings & Large Events',
    Icon: HeartHandshake,
    summary:
      'Full-scale Nigerian and contemporary African banquet curation with tasting consultations and uniformed service stewards.',
    highlights: ['Menu tasting sessions', 'Multi-course traditional & continental spreads', '76–150+ guest capacity'],
  },
  {
    type: 'Private Dining',
    Icon: Utensils,
    summary:
      'Intimate chef-led multi-course dinners hosted at your residence or private dining suite with curated Zobo & palm pairings.',
    highlights: ['Bespoke seasonal tasting menu', 'Tableware & attentive service', 'Intimate 10–25 guest focus'],
  },
];

const GUEST_BANDS = [
  {
    band: 'Intimate (10-25)',
    label: '10 – 25 Guests',
    note: 'Executive meetings, family brunches, and private home dining.',
  },
  {
    band: 'Gathering (26-75)',
    label: '26 – 75 Guests',
    note: 'Milestones, studio launches, bridal showers, and mid-size socials.',
  },
  {
    band: 'Grand Event (76-150+)',
    label: '76 – 150+ Guests',
    note: 'Weddings, corporate galas, and full banquet hospitality.',
  },
];

export function CateringPage() {
  const { data: settingsData } = usePublicSettingsQuery();
  const whatsappNumber = settingsData?.settings.whatsapp_number ?? '2348005672026';

  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    buildCateringWhatsAppMessage({})
  );

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="bg-deep-forest-green text-soft-cream py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <Reveal className="lg:col-span-6 flex flex-col gap-5">
            <span className="font-label text-xs font-medium uppercase tracking-widest text-muted-gold">
              KORA Event &amp; Corporate Catering
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-tight">
              Generous African hospitality, tailored to your guest list.
            </h1>
            <p className="font-body text-sm sm:text-base text-soft-cream/85 leading-relaxed">
              Every catering event is quoted individually by our Port Harcourt kitchen operations
              team, separately from everyday meal orders, so menu balance, portion counts, and
              service staffing fit your occasion cleanly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/catering/enquiry"
                className="min-h-[48px] px-6 py-3 bg-warm-terracotta text-on-warm-terracotta rounded-lg font-label text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 transition-opacity"
              >
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                <span>Submit Catering Enquiry</span>
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-6 py-3 border border-soft-cream/40 text-soft-cream rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-soft-cream/10 transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Chat Catering Desk</span>
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-soft-cream/20 aspect-[16/10] bg-charcoal group">
              <KoraImage
                src="/src/assets/images/kora_catering_spread_1795780992808.jpg"
                alt="KORA catering chafing spread"
                className="transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Four Packages */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 py-12 lg:py-16">
        <Reveal className="mb-8">
          <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
            Curated Experiences
          </span>
          <h2 className="font-headline text-3xl font-semibold text-on-surface mt-1">
            Four Ways We Cater
          </h2>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CATERING_PACKAGES.map((pkg) => {
            const Icon = pkg.Icon;
            return (
              <StaggerItem key={pkg.type}>
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.25 }}
                  className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col justify-between gap-5 h-full hover:border-primary/40 hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="w-11 h-11 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-headline text-2xl font-semibold text-on-surface">
                      {pkg.type}
                    </h3>
                    <p className="font-body text-sm text-on-surface-variant mt-2 leading-relaxed">
                      {pkg.summary}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs font-body text-on-surface">
                      {pkg.highlights.map((h) => (
                        <li key={h} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-warm-terracotta shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={`/catering/enquiry?type=${encodeURIComponent(pkg.type)}`}
                    className="inline-flex items-center gap-1.5 font-label text-sm font-medium text-primary hover:underline pt-3 border-t border-outline-variant"
                  >
                    <span>Request quote for {pkg.type}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Guest Tiers & Sample Menu Imagery */}
      <section className="bg-surface-container-low border-y border-outline-variant py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
                Guest Capacity Bands
              </span>
              <h2 className="font-headline text-3xl font-semibold text-on-surface mt-1">
                Sized Around Your Celebration
              </h2>
            </div>
            <Link
              to="/catering/enquiry"
              className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 self-start md:self-auto hover:bg-success"
            >
              <span>Start Enquiry Form</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {GUEST_BANDS.map((tier) => (
              <Link
                key={tier.band}
                to={`/catering/enquiry?band=${encodeURIComponent(tier.band)}`}
                className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 hover:border-primary transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-secondary">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span className="font-label text-xs font-semibold uppercase tracking-wider">
                    {tier.band}
                  </span>
                </div>
                <h3 className="font-headline text-2xl font-semibold text-on-surface">
                  {tier.label}
                </h3>
                <p className="font-body text-sm text-on-surface-variant">{tier.note}</p>
              </Link>
            ))}
          </div>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StaggerItem>
              <div className="rounded-2xl overflow-hidden border border-outline-variant aspect-[4/3] bg-surface-container group">
                <KoraImage
                  src="/src/assets/images/kora_hero_jollof_1795780992392.jpg"
                  alt="Smoky Party Jollof buffet trays"
                  className="transition-transform duration-700 group-hover:scale-105"
                />
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="rounded-2xl overflow-hidden border border-outline-variant aspect-[4/3] bg-surface-container group">
                <KoraImage
                  src="/src/assets/images/kora_small_chops_1795780991441.jpg"
                  alt="Small chops celebration platters"
                  className="transition-transform duration-700 group-hover:scale-105"
                />
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="rounded-2xl overflow-hidden border border-outline-variant aspect-[4/3] bg-surface-container group">
                <KoraImage
                  src="/src/assets/images/kora_zobo_tigernut_1795780993377.jpg"
                  alt="Hibiscus zobo and tigernut drink dispensers"
                  className="transition-transform duration-700 group-hover:scale-105"
                />
              </div>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>
    </div>
  );
}
