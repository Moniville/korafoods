import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Reveal } from '../../components/shared/MotionPrimitives';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z.string().trim().max(25).optional(),
  subject: z.string().trim().min(2, 'Please enter a subject').max(120),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(1200),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

export function ContactPage() {
  const { data: settingsData } = usePublicSettingsQuery();
  const settings = settingsData?.settings;

  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
  });

  const onSubmit = async (values: ContactFormValues) => {
    setServerError(null);
    try {
      await koraApi.submitContactMessage(values);
      setSent(true);
      reset();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to send message');
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsapp_number ?? '2348005672026',
    'Hello KORA Kitchen, I have a question.'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12">
      <Reveal className="max-w-2xl mb-10">
        <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
          Port Harcourt Kitchen &amp; Guest Support
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface mt-1">
          Get in Touch with KORA
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-2">
          Questions about dietary requests, group pickups, or upcoming Port Harcourt celebrations?
          Reach our kitchen desk directly.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Info Cards */}
        <Reveal delay={0.05} className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              Port Harcourt Kitchen
            </h2>

            <div className="flex items-start gap-3 text-sm">
              <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-title font-semibold text-on-surface">Address</p>
                <p className="font-body text-on-surface-variant">
                  {settings?.address ?? '14 Tombia Extension, GRA Phase 2, Port Harcourt'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm">
              <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-title font-semibold text-on-surface">Opening Hours</p>
                <p className="font-body text-on-surface-variant">
                  {settings?.opening_hours ?? 'Mon – Sun: 10:00 AM – 10:00 PM'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm">
              <Phone className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-title font-semibold text-on-surface">Phone</p>
                <p className="font-mono text-on-surface-variant">
                  {settings?.contact_phone ?? '+234 800 KORA 2026'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm">
              <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-title font-semibold text-on-surface">Email</p>
                <p className="font-body text-on-surface-variant">
                  {settings?.email ?? 'hello@korakitchen.ng'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-deep-forest-green text-soft-cream rounded-2xl p-6 flex flex-col gap-3">
            <h3 className="font-headline text-xl font-semibold">Instant WhatsApp Desk</h3>
            <p className="font-body text-xs text-soft-cream/85 leading-relaxed">
              Prefer messaging? Chat with our Port Harcourt order &amp; catering coordinators directly
              on WhatsApp.
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 bg-warm-terracotta text-on-warm-terracotta rounded-lg font-label text-sm font-semibold inline-flex items-center gap-2 self-start hover:opacity-95"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Open WhatsApp Chat</span>
            </a>
          </div>
        </Reveal>

        {/* Contact Form */}
        <Reveal delay={0.1} className="lg:col-span-7">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-4"
          >
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Send a Message
            </h2>

            {sent && (
              <div className="bg-primary-container text-on-primary-container rounded-xl p-4 flex items-center gap-2.5 text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Thank you! Your message has been received by the KORA Kitchen team.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-name" className="block font-label text-xs font-medium mb-1.5">
                  Name *
                </label>
                <input
                  id="c-name"
                  type="text"
                  {...register('name')}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                {errors.name && <p className="text-xs text-error mt-1">{errors.name.message}</p>}
              </div>
              <div>
                <label htmlFor="c-email" className="block font-label text-xs font-medium mb-1.5">
                  Email *
                </label>
                <input
                  id="c-email"
                  type="email"
                  {...register('email')}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                {errors.email && <p className="text-xs text-error mt-1">{errors.email.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-phone" className="block font-label text-xs font-medium mb-1.5">
                  Phone (optional)
                </label>
                <input
                  id="c-phone"
                  type="tel"
                  {...register('phone')}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="c-subject" className="block font-label text-xs font-medium mb-1.5">
                  Subject *
                </label>
                <input
                  id="c-subject"
                  type="text"
                  {...register('subject')}
                  placeholder="Allergen question, feedback..."
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                {errors.subject && <p className="text-xs text-error mt-1">{errors.subject.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="c-message" className="block font-label text-xs font-medium mb-1.5">
                Message *
              </label>
              <textarea
                id="c-message"
                rows={4}
                {...register('message')}
                className="w-full p-3.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
              />
              {errors.message && <p className="text-xs text-error mt-1">{errors.message.message}</p>}
            </div>

            {serverError && (
              <div className="bg-error-container text-on-error-container rounded-xl px-4 py-3 text-sm">
                {serverError}
              </div>
            )}

            <div className="pt-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={isSubmitting}
                className="min-h-[46px] px-6 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success disabled:opacity-60 transition-colors"
              >
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </motion.button>
            </div>
          </form>
        </Reveal>
      </div>
    </div>
  );
}
