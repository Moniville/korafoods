import { useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAdminCateringQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { CateringEnquiry, CateringQuotation, EnquiryStatus } from '../../types/domain';
import { formatNairaFromKobo, nairaToKobo } from '../../utils/currency';

const ALLOWED_ENQUIRY_NEXT: Record<EnquiryStatus, EnquiryStatus[]> = {
  New: ['Under Review', 'Contacted', 'Declined'],
  'Under Review': ['Contacted', 'Quotation Prepared', 'Declined'],
  Contacted: ['Quotation Prepared', 'Declined'],
  'Quotation Prepared': ['Quotation Sent', 'Accepted', 'Declined'],
  'Quotation Sent': ['Accepted', 'Declined', 'Completed'],
  Accepted: ['Completed', 'Declined'],
  Declined: ['Under Review'],
  Completed: [],
};

interface QuoteItemDraft {
  itemName: string;
  quantity: number;
  unitPriceNaira: number;
}

export function AdminCateringPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useAdminCateringQuery(true);
  const enquiries = data?.enquiries ?? [];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [quoteDesc, setQuoteDesc] = useState('');
  const [serviceChargeNaira, setServiceChargeNaira] = useState(25000);
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
  );
  const [quoteStatus, setQuoteStatus] = useState<CateringQuotation['quotation_status']>('Draft');
  const [quoteItems, setQuoteItems] = useState<QuoteItemDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selected = enquiries.find((e) => e.id === selectedId);

  const openEnquiry = (enq: CateringEnquiry) => {
    setSelectedId(enq.id);
    setInternalNotes(enq.internal_notes ?? '');
    setFeedback(null);
    if (enq.quotation) {
      setQuoteDesc(enq.quotation.quotation_description);
      setServiceChargeNaira(Math.trunc(enq.quotation.service_charge_kobo / 100));
      setValidUntil(enq.quotation.valid_until);
      setQuoteStatus(enq.quotation.quotation_status);
      setQuoteItems(
        enq.quotation.items.map((item) => ({
          itemName: item.item_name,
          quantity: item.quantity,
          unitPriceNaira: Math.trunc(item.unit_price_kobo / 100),
        }))
      );
    } else {
      setQuoteDesc(`Custom ${enq.event_type} menu proposal for ${enq.estimated_guests} guests.`);
      setServiceChargeNaira(25000);
      setValidUntil(new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10));
      setQuoteStatus('Draft');
      setQuoteItems([
        {
          itemName: `${enq.event_type} Main Buffet Menu (per guest)`,
          quantity: enq.estimated_guests,
          unitPriceNaira: 9500,
        },
      ]);
    }
  };

  const refreshCatering = async () => {
    await queryClient.invalidateQueries({ queryKey: ['kora', 'admin', 'catering'] });
    await queryClient.invalidateQueries({ queryKey: ['kora', 'admin', 'overview'] });
  };

  const handleStatusTransition = async (nextStatus: EnquiryStatus) => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await koraApi.updateCateringEnquiry(selected.id, {
        enquiryStatus: nextStatus,
        internalNotes,
      });
      await refreshCatering();
      setFeedback(`Enquiry updated to ${nextStatus}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update enquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await koraApi.updateCateringEnquiry(selected.id, { internalNotes });
      await refreshCatering();
      setFeedback('Internal notes saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save notes');
    } finally {
      setSaving(false);
    }
  };

  const subtotalKobo = quoteItems.reduce(
    (s, item) => s + nairaToKobo(Math.max(0, item.unitPriceNaira)) * Math.max(1, item.quantity),
    0
  );
  const serviceChargeKobo = nairaToKobo(Math.max(0, serviceChargeNaira));
  const proposedTotalKobo = subtotalKobo + serviceChargeKobo;

  const handleSaveQuotation = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      await koraApi.upsertCateringQuotation(selected.id, {
        quotationDescription: quoteDesc.trim(),
        serviceChargeKobo,
        validUntil,
        quotationStatus: quoteStatus,
        items: quoteItems.map((i) => ({
          itemName: i.itemName.trim(),
          quantity: Math.max(1, Math.trunc(i.quantity)),
          unitPriceKobo: nairaToKobo(Math.max(0, i.unitPriceNaira)),
        })),
      });
      await refreshCatering();
      setFeedback('Catering quotation saved cleanly.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save quotation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-on-surface-variant">Loading enquiries...</div>
        ) : enquiries.length === 0 ? (
          <div className="p-10 text-center text-sm text-on-surface-variant">
            No catering enquiries submitted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low border-b border-outline-variant font-label text-xs text-on-surface-variant">
                <tr>
                  <th className="py-3.5 px-4">Reference</th>
                  <th className="py-3.5 px-4">Client</th>
                  <th className="py-3.5 px-4">Event &amp; Date</th>
                  <th className="py-3.5 px-4">Guests</th>
                  <th className="py-3.5 px-4">Quotation</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {enquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4 font-mono font-medium text-primary whitespace-nowrap">
                      {enq.enquiry_reference}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-on-surface">{enq.customer_name}</p>
                      <p className="text-xs text-on-surface-variant">{enq.customer_phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <p className="font-medium text-on-surface">{enq.event_type}</p>
                      <p className="text-on-surface-variant font-mono">{enq.event_date}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                      {enq.estimated_guests} ({enq.guest_count_band})
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                      {enq.quotation ? (
                        <div>
                          <span className="font-semibold text-primary">
                            {formatNairaFromKobo(enq.quotation.proposed_amount_kobo)}
                          </span>
                          <span className="block text-on-surface-variant">
                            {enq.quotation.quotation_status}
                          </span>
                        </div>
                      ) : (
                        <span className="text-on-surface-variant">Not quoted</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={enq.enquiry_status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEnquiry(enq)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-outline-variant hover:border-primary font-label text-xs font-medium"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Quote &amp; Manage</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Enquiry & Quotation Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-charcoal/40" onClick={() => setSelectedId(null)} />
          <aside className="relative z-10 w-full max-w-2xl bg-surface-container-lowest h-full border-l border-outline-variant flex flex-col overflow-y-auto">
            <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between sticky top-0 bg-surface-container-lowest z-10">
              <div>
                <p className="font-mono text-lg font-semibold text-primary">
                  {selected.enquiry_reference}
                </p>
                <p className="font-body text-xs text-on-surface-variant">
                  {selected.event_type} · {selected.event_date} · {selected.estimated_guests} guests
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close catering drawer"
                className="w-10 h-10 inline-flex items-center justify-center rounded-full hover:bg-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-6">
              {feedback && (
                <div className="bg-primary-container text-on-primary-container rounded-xl px-4 py-3 text-xs font-medium">
                  {feedback}
                </div>
              )}

              {/* Enquiry Status & Details */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-label text-xs font-medium text-on-surface-variant">
                    Enquiry Status
                  </span>
                  <StatusBadge status={selected.enquiry_status} />
                </div>

                {ALLOWED_ENQUIRY_NEXT[selected.enquiry_status].length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant">
                    {ALLOWED_ENQUIRY_NEXT[selected.enquiry_status].map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        disabled={saving}
                        onClick={() => handleStatusTransition(nextSt)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label text-xs font-medium hover:bg-success disabled:opacity-50"
                      >
                        Move to {nextSt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-sm space-y-1.5">
                <p>
                  <strong>Client:</strong> {selected.customer_name} ({selected.customer_email},{' '}
                  {selected.customer_phone})
                </p>
                <p>
                  <strong>Venue &amp; Style:</strong> {selected.event_location} ·{' '}
                  {selected.preferred_service_style}
                </p>
                <p>
                  <strong>Menu Preferences:</strong> {selected.food_preferences}
                </p>
                {selected.budget_range && (
                  <p>
                    <strong>Budget Range:</strong> {selected.budget_range}
                  </p>
                )}
              </div>

              {/* Internal Notes */}
              <div className="flex flex-col gap-2">
                <label className="font-label text-xs font-medium">Internal Operations Notes</label>
                <textarea
                  rows={2}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full p-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveNotes}
                  className="self-start min-h-[36px] px-4 py-1.5 border border-outline-variant rounded-lg font-label text-xs font-medium"
                >
                  Save Notes
                </button>
              </div>

              {/* Quotation Builder */}
              <form
                onSubmit={handleSaveQuotation}
                className="border-t border-outline-variant pt-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-xl font-semibold text-on-surface">
                    Quotation Builder
                  </h3>
                  <span className="font-mono text-base font-semibold text-primary tabular-nums">
                    Total: {formatNairaFromKobo(proposedTotalKobo)}
                  </span>
                </div>

                <div>
                  <label className="block font-label text-xs font-medium mb-1">
                    Proposal Summary
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={quoteDesc}
                    onChange={(e) => setQuoteDesc(e.target.value)}
                    className="w-full p-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-xs font-medium">Line Items (₦)</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuoteItems((prev) => [
                          ...prev,
                          { itemName: 'Small Chops Platter', quantity: 5, unitPriceNaira: 18000 },
                        ])
                      }
                      className="inline-flex items-center gap-1 font-label text-xs font-medium text-primary hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Line
                    </button>
                  </div>

                  {quoteItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        value={item.itemName}
                        onChange={(e) => {
                          const next = [...quoteItems];
                          next[idx] = { ...next[idx], itemName: e.target.value };
                          setQuoteItems(next);
                        }}
                        className="col-span-6 min-h-[38px] px-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={item.quantity}
                        onChange={(e) => {
                          const next = [...quoteItems];
                          next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                          setQuoteItems(next);
                        }}
                        className="col-span-2 min-h-[38px] px-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        required
                        value={item.unitPriceNaira}
                        onChange={(e) => {
                          const next = [...quoteItems];
                          next[idx] = { ...next[idx], unitPriceNaira: Number(e.target.value) };
                          setQuoteItems(next);
                        }}
                        className="col-span-3 min-h-[38px] px-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-xs"
                      />
                      {quoteItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuoteItems((p) => p.filter((_, i) => i !== idx))}
                          className="col-span-1 text-error p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-label text-xs font-medium mb-1">
                      Service &amp; Setup Fee (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={serviceChargeNaira}
                      onChange={(e) => setServiceChargeNaira(Number(e.target.value))}
                      className="w-full min-h-[40px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-medium mb-1">
                      Valid Until
                    </label>
                    <input
                      type="date"
                      value={validUntil}
                      onChange={(e) => setValidUntil(e.target.value)}
                      className="w-full min-h-[40px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-label text-xs font-medium mb-1">
                      Quotation Status
                    </label>
                    <select
                      value={quoteStatus}
                      onChange={(e) =>
                        setQuoteStatus(e.target.value as CateringQuotation['quotation_status'])
                      }
                      className="w-full min-h-[40px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Declined">Declined</option>
                      <option value="Expired">Expired</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success self-start disabled:opacity-60"
                >
                  {saving ? 'Saving Quotation...' : 'Save Quotation'}
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
