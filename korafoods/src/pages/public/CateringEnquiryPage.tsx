import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Reveal } from '../../components/shared/MotionPrimitives';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { CateringEnquiry } from '../../types/domain';
import { buildCateringWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';

const enquiryFormSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your name').max(120),
  customerPhone: z.string().trim().min(7, 'Please enter a valid phone number').max(25),
  customerEmail: z.string().trim().email('Please enter a valid email address'),
  eventType: z.enum([
    'Corporate Catering',
    'Celebration Catering',
    'Weddings & Large Events',
    'Private Dining',
  ]),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please pick an event date'),
  eventLocation: z.string().trim().min(3, 'Enter your venue or area in Port Harcourt').max(200),
  guestCountBand: z.enum([
    'Intimate (10-25)',
    'Gathering (26-75)',
    'Grand Event (76-150+)',
  ]),
  estimatedGuests: z.coerce
    .number()
    .int()
    .min(10, 'Minimum 10 guests for catering')
    .max(2000),
  preferredServiceStyle: z.string().trim().min(2),
  foodPreferences: z
    .string()
    .trim()
    .min(5, 'Share preferred dishes, proteins, or dietary needs')
    .max(800),
  budgetRange: z.string().trim().max(100).optional(),
  additionalRequirements: z.string().trim().max(800).optional(),
});

type EnquiryFormInput = z.input<typeof enquiryFormSchema>;
type EnquiryFormValues = z.output<typeof enquiryFormSchema>;

export function CateringEnquiryPage() {
  const [searchParams] = useSearchParams();
  const { data: settingsData } = usePublicSettingsQuery();
  const [submittedEnquiry, setSubmittedEnquiry] = useState<CateringEnquiry | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const defaultTypeParam = searchParams.get('type');
  const validTypes = [
    'Corporate Catering',
    'Celebration Catering',
    'Weddings & Large Events',
    'Private Dining',
  ] as const;
  const initialType = validTypes.includes(defaultTypeParam as (typeof validTypes)[number])
    ? (defaultTypeParam as (typeof validTypes)[number])
    : 'Corporate Catering';

  const defaultBandParam = searchParams.get('band');
  const validBands = [
    'Intimate (10-25)',
    'Gathering (26-75)',
    'Grand Event (76-150+)',
  ] as const;
  const initialBand = validBands.includes(defaultBandParam as (typeof validBands)[number])
    ? (defaultBandParam as (typeof validBands)[number])
    : 'Gathering (26-75)';

  const tomorrow = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormInput, unknown, EnquiryFormValues>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      eventType: initialType,
      eventDate: tomorrow,
      eventLocation: '',
      guestCountBand: initialBand,
      estimatedGuests: initialBand === 'Intimate (10-25)' ? 20 : initialBand === 'Grand Event (76-150+)' ? 100 : 45,
      preferredServiceStyle: 'Buffet Setup',
      foodPreferences: '',
      budgetRange: '₦300,000 – ₦600,000',
      additionalRequirements: '',
    },
  });

  const onSubmit = async (values: EnquiryFormValues) => {
    setServerError(null);
    try {
      const { enquiry } = await koraApi.submitCateringEnquiry(values);
      setSubmittedEnquiry(enquiry);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to submit enquiry');
    }
  };

  if (submittedEnquiry) {
    const whatsappUrl = buildWhatsAppUrl(
      settingsData?.settings.whatsapp_number ?? '2348005672026',
      buildCateringWhatsAppMessage({
        enquiryReference: submittedEnquiry.enquiry_reference,
        eventType: submittedEnquiry.event_type,
        guestBand: submittedEnquiry.guest_count_band,
      })
    );

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-10 flex flex-col gap-5"
        >
          <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
              Catering Enquiry Received
            </p>
            <h1 className="font-display text-3xl font-semibold text-on-surface mt-1">
              Reference: <span className="font-mono text-primary">{submittedEnquiry.enquiry_reference}</span>
            </h1>
            <p className="font-body text-sm text-on-surface-variant mt-2 leading-relaxed">
              Thank you, {submittedEnquiry.customer_name}. Our Port Harcourt catering coordinator
              will review your {submittedEnquiry.event_type} details for{' '}
              {submittedEnquiry.estimated_guests} guests and prepare a tailored quotation.
            </p>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-xs text-on-surface-variant">Event Date</span>
              <p className="font-mono font-medium">{submittedEnquiry.event_date}</p>
            </div>
            <div>
              <span className="text-xs text-on-surface-variant">Location</span>
              <p className="font-medium">{submittedEnquiry.event_location}</p>
            </div>
            <div>
              <span className="text-xs text-on-surface-variant">Service Style</span>
              <p className="font-medium">{submittedEnquiry.preferred_service_style}</p>
            </div>
            <div>
              <span className="text-xs text-on-surface-variant">Status</span>
              <p className="font-medium text-primary">{submittedEnquiry.enquiry_status}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Discuss Quote on WhatsApp</span>
            </a>
            <Link
              to="/menu"
              className="min-h-[44px] px-5 py-2.5 border border-outline-variant bg-surface-container-lowest rounded-lg font-label text-sm font-medium inline-flex items-center hover:border-primary"
            >
              Browse Everyday Menu
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <Link
        to="/catering"
        className="inline-flex items-center gap-1.5 font-label text-xs font-medium text-primary hover:underline mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to Catering Overview</span>
      </Link>

      <Reveal className="mb-8">
        <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
          Bespoke Event Proposals
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface mt-1">
          Request a Catering Quotation
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-1.5">
          Share your event date, guest count, and preferred dishes. Our team prepares custom
          itemised quotations within 24 hours.
        </p>
      </Reveal>

      <Reveal delay={0.05}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="cat-name" className="block font-label text-xs font-medium mb-1.5">
              Contact Name *
            </label>
            <input
              id="cat-name"
              type="text"
              {...register('customerName')}
              placeholder="Amaka Nwosu"
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            />
            {errors.customerName && <p className="text-xs text-error mt-1">{errors.customerName.message}</p>}
          </div>
          <div>
            <label htmlFor="cat-phone" className="block font-label text-xs font-medium mb-1.5">
              Phone / WhatsApp *
            </label>
            <input
              id="cat-phone"
              type="tel"
              {...register('customerPhone')}
              placeholder="+234 809 555 0144"
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            />
            {errors.customerPhone && <p className="text-xs text-error mt-1">{errors.customerPhone.message}</p>}
          </div>
          <div>
            <label htmlFor="cat-email" className="block font-label text-xs font-medium mb-1.5">
              Email Address *
            </label>
            <input
              id="cat-email"
              type="email"
              {...register('customerEmail')}
              placeholder="events@company.ng"
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            />
            {errors.customerEmail && <p className="text-xs text-error mt-1">{errors.customerEmail.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-outline-variant">
          <div>
            <label htmlFor="cat-type" className="block font-label text-xs font-medium mb-1.5">
              Event Package Type *
            </label>
            <select
              id="cat-type"
              {...register('eventType')}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            >
              <option value="Corporate Catering">Corporate Catering</option>
              <option value="Celebration Catering">Celebration Catering</option>
              <option value="Weddings & Large Events">Weddings &amp; Large Events</option>
              <option value="Private Dining">Private Dining</option>
            </select>
          </div>
          <div>
            <label htmlFor="cat-date" className="block font-label text-xs font-medium mb-1.5">
              Event Date *
            </label>
            <input
              id="cat-date"
              type="date"
              {...register('eventDate')}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm focus:outline-none focus:border-primary"
            />
            {errors.eventDate && <p className="text-xs text-error mt-1">{errors.eventDate.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label htmlFor="cat-band" className="block font-label text-xs font-medium mb-1.5">
              Guest Band *
            </label>
            <select
              id="cat-band"
              {...register('guestCountBand')}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            >
              <option value="Intimate (10-25)">Intimate (10–25)</option>
              <option value="Gathering (26-75)">Gathering (26–75)</option>
              <option value="Grand Event (76-150+)">Grand Event (76–150+)</option>
            </select>
          </div>
          <div>
            <label htmlFor="cat-guests" className="block font-label text-xs font-medium mb-1.5">
              Estimated Guests *
            </label>
            <input
              id="cat-guests"
              type="number"
              min={10}
              max={2000}
              {...register('estimatedGuests')}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm focus:outline-none focus:border-primary"
            />
            {errors.estimatedGuests && <p className="text-xs text-error mt-1">{errors.estimatedGuests.message}</p>}
          </div>
          <div>
            <label htmlFor="cat-style" className="block font-label text-xs font-medium mb-1.5">
              Service Style
            </label>
            <select
              id="cat-style"
              {...register('preferredServiceStyle')}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            >
              <option value="Buffet Setup">Buffet Setup (Chafing Dishes)</option>
              <option value="Executive Individual Boxes">Executive Individual Boxes</option>
              <option value="Plated Table Service">Plated Table Service</option>
              <option value="Drop-Off Party Trays">Drop-Off Party Trays</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cat-location" className="block font-label text-xs font-medium mb-1.5">
              Event Venue / Port Harcourt Location *
            </label>
            <input
              id="cat-location"
              type="text"
              {...register('eventLocation')}
              placeholder="e.g. Old GRA, Port Harcourt"
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            />
            {errors.eventLocation && <p className="text-xs text-error mt-1">{errors.eventLocation.message}</p>}
          </div>
          <div>
            <label htmlFor="cat-budget" className="block font-label text-xs font-medium mb-1.5">
              Indicative Budget Range (optional)
            </label>
            <select
              id="cat-budget"
              {...register('budgetRange')}
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            >
              <option value="₦150,000 – ₦300,000">₦150,000 – ₦300,000</option>
              <option value="₦300,000 – ₦600,000">₦300,000 – ₦600,000</option>
              <option value="₦600,000 – ₦1,200,000">₦600,000 – ₦1,200,000</option>
              <option value="₦1,200,000+">₦1,200,000+</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="cat-food" className="block font-label text-xs font-medium mb-1.5">
            Preferred Dishes &amp; Menu Notes *
          </label>
          <textarea
            id="cat-food"
            rows={3}
            {...register('foodPreferences')}
            placeholder="e.g. Smoky Party Jollof, Coconut Rice, Grilled Peppered Turkey, Small Chops, Zobo & Tigernut pitchers..."
            className="w-full p-3.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
          />
          {errors.foodPreferences && <p className="text-xs text-error mt-1">{errors.foodPreferences.message}</p>}
        </div>

        <div>
          <label htmlFor="cat-notes" className="block font-label text-xs font-medium mb-1.5">
            Dietary Needs or Setup Notes (optional)
          </label>
          <textarea
            id="cat-notes"
            rows={2}
            {...register('additionalRequirements')}
            placeholder="Allergies, service stewards needed, arrival window..."
            className="w-full p-3.5 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>

        {serverError && (
          <div className="bg-error-container text-on-error-container rounded-xl px-4 py-3 text-sm">
            {serverError}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={isSubmitting}
            className="min-h-[48px] px-7 py-3 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success disabled:opacity-60 transition-colors"
          >
            {isSubmitting ? 'Submitting Enquiry...' : 'Submit Catering Enquiry'}
          </motion.button>
        </div>
      </form>
      </Reveal>
    </div>
  );
}
