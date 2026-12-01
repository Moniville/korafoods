import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Save, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAdminSettingsQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { DeliveryZone } from '../../types/domain';
import { formatNairaFromKobo, nairaToKobo } from '../../utils/currency';

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useAdminSettingsQuery(true);
  const settings = data?.settings;
  const deliveryZones = data?.deliveryZones ?? [];

  const [businessName, setBusinessName] = useState('KORA');
  const [tagline, setTagline] = useState('');
  const [supportingMessage, setSupportingMessage] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [openingHours, setOpeningHours] = useState('');
  const [isAcceptingOrders, setIsAcceptingOrders] = useState(true);
  const [depositPct, setDepositPct] = useState(50);
  const [minOrderNaira, setMinOrderNaira] = useState(3000);
  const [defaultDeliveryNaira, setDefaultDeliveryNaira] = useState(2000);

  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFeeNaira, setNewZoneFeeNaira] = useState(2000);
  const [newZoneEta, setNewZoneEta] = useState('35 – 50 mins');

  // Security & recovery state
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [customRecovery, setCustomRecovery] = useState('');
  const [regenerateRecovery, setRegenerateRecovery] = useState(false);
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);
  const [securityMessage, setSecurityMessage] = useState<string | null>(null);
  const [securityError, setSecurityError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setBusinessName(settings.business_name);
    setTagline(settings.tagline);
    setSupportingMessage(settings.supporting_message);
    setContactPhone(settings.contact_phone);
    setWhatsappNumber(settings.whatsapp_number);
    setEmail(settings.email);
    setAddress(settings.address);
    setOpeningHours(settings.opening_hours);
    setIsAcceptingOrders(settings.is_accepting_orders);
    setDepositPct(settings.deposit_percentage);
    setMinOrderNaira(Math.trunc(settings.minimum_order_kobo / 100));
    setDefaultDeliveryNaira(Math.trunc(settings.default_delivery_fee_kobo / 100));
  }, [settings]);

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['kora', 'admin', 'settings'] });
    await queryClient.invalidateQueries({ queryKey: ['kora', 'settings'] });
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await koraApi.updateBusinessSettings({
        business_name: businessName,
        tagline,
        supporting_message: supportingMessage,
        contact_phone: contactPhone,
        whatsapp_number: whatsappNumber,
        email,
        address,
        opening_hours: openingHours,
        is_accepting_orders: isAcceptingOrders,
        deposit_percentage: Number(depositPct),
        minimum_order_kobo: nairaToKobo(minOrderNaira),
        default_delivery_fee_kobo: nairaToKobo(defaultDeliveryNaira),
      });
      await refreshAll();
      setFeedback('Business configuration saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddZone = async (e: FormEvent) => {
    e.preventDefault();
    if (!newZoneName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await koraApi.upsertDeliveryZone(null, {
        name: newZoneName.trim(),
        city: 'Port Harcourt',
        fee_kobo: nairaToKobo(newZoneFeeNaira),
        estimated_time: newZoneEta.trim(),
        is_active: true,
      });
      setNewZoneName('');
      await refreshAll();
      setFeedback('Port Harcourt delivery zone added.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to add zone');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleZone = async (zone: DeliveryZone) => {
    await koraApi.upsertDeliveryZone(zone.id, {
      name: zone.name,
      city: zone.city,
      fee_kobo: zone.fee_kobo,
      estimated_time: zone.estimated_time,
      is_active: !zone.is_active,
    });
    await refreshAll();
  };

  const handleUpdateSecurity = async (e: FormEvent) => {
    e.preventDefault();
    setSecurityError(null);
    setSecurityMessage(null);
    setIssuedRecoveryCode(null);

    if (!currentPasscode.trim()) {
      setSecurityError('Enter your current administrator password.');
      return;
    }
    if (!newPasscode.trim() && !customRecovery.trim() && !regenerateRecovery) {
      setSecurityError('Specify a new password or choose to update/generate a recovery passcode.');
      return;
    }

    setSaving(true);
    try {
      const res = await koraApi.updateAdminSecurity({
        currentPasscode,
        newPasscode: newPasscode.trim() || undefined,
        customRecoveryPasscode: customRecovery.trim() || undefined,
        regenerateRecovery,
      });
      setCurrentPasscode('');
      setNewPasscode('');
      setCustomRecovery('');
      setRegenerateRecovery(false);
      if (res.recoveryPasscode) {
        setIssuedRecoveryCode(res.recoveryPasscode);
      }
      setSecurityMessage('Administrator credentials updated cleanly.');
    } catch (err) {
      setSecurityError(err instanceof Error ? err.message : 'Unable to update credentials');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-sm text-on-surface-variant">Loading business settings...</div>;
  }

  return (
    <div className="flex flex-col gap-8">
      {feedback && (
        <div className="bg-primary-container text-on-primary-container rounded-xl px-4 py-3 text-sm font-medium">
          {feedback}
        </div>
      )}

      {/* Business & Ordering Rules */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4">
          <div>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Kitchen Operations &amp; Payment Rules
            </h2>
            <p className="font-body text-xs text-on-surface-variant">
              Controls deposit %, minimum order thresholds, and storefront open/paused state.
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant cursor-pointer">
            <input
              type="checkbox"
              checked={isAcceptingOrders}
              onChange={(e) => setIsAcceptingOrders(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="font-label text-xs font-semibold">
              {isAcceptingOrders ? 'Accepting Customer Orders' : 'Kitchen Paused'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-xs font-medium mb-1">Business Name</label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">Opening Hours</label>
            <input
              type="text"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-xs font-medium mb-1">Primary Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">Supporting Message</label>
            <input
              type="text"
              value={supportingMessage}
              onChange={(e) => setSupportingMessage(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-label text-xs font-medium mb-1">Contact Phone</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">WhatsApp Digits</label>
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block font-label text-xs font-medium mb-1">Port Harcourt Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-outline-variant">
          <div>
            <label className="block font-label text-xs font-medium mb-1">
              Partial Deposit % (1–99)
            </label>
            <input
              type="number"
              min={1}
              max={99}
              value={depositPct}
              onChange={(e) => setDepositPct(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">
              Minimum Order (₦)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderNaira}
              onChange={(e) => setMinOrderNaira(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">
              Default Delivery Fee (₦)
            </label>
            <input
              type="number"
              min={0}
              value={defaultDeliveryNaira}
              onChange={(e) => setDefaultDeliveryNaira(Number(e.target.value))}
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="self-start min-h-[44px] px-6 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success disabled:opacity-60"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Business Settings'}</span>
        </button>
      </form>

      {/* Delivery Zones */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5">
        <div>
          <h2 className="font-headline text-2xl font-semibold text-on-surface">
            Port Harcourt Delivery Zones
          </h2>
          <p className="font-body text-xs text-on-surface-variant">
            Manage neighbourhood delivery fees and availability.
          </p>
        </div>

        <div className="divide-y divide-outline-variant border border-outline-variant rounded-xl px-4">
          {deliveryZones.map((zone) => (
            <div key={zone.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium text-on-surface">{zone.name}</p>
                <p className="text-xs text-on-surface-variant">
                  {zone.city} · {zone.estimated_time}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold text-primary tabular-nums">
                  {formatNairaFromKobo(zone.fee_kobo)}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleZone(zone)}
                  className={`px-3 py-1 rounded-full font-label text-xs font-medium ${
                    zone.is_active
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {zone.is_active ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddZone} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2">
          <input
            type="text"
            placeholder="Zone name (e.g. Choba)"
            value={newZoneName}
            onChange={(e) => setNewZoneName(e.target.value)}
            className="min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Fee (₦)"
            value={newZoneFeeNaira}
            onChange={(e) => setNewZoneFeeNaira(Number(e.target.value))}
            className="min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
          />
          <input
            type="text"
            placeholder="ETA (e.g. 45-60 mins)"
            value={newZoneEta}
            onChange={(e) => setNewZoneEta(e.target.value)}
            className="min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
          />
          <button
            type="submit"
            disabled={saving || !newZoneName.trim()}
            className="min-h-[42px] px-4 py-2 bg-primary text-on-primary rounded-lg font-label text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-success disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Add Zone</span>
          </button>
        </form>
      </section>

      {/* Administrator Password & Recovery Passcode */}
      <form
        onSubmit={handleUpdateSecurity}
        className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5"
      >
        <div className="flex items-start gap-3 border-b border-outline-variant pb-4">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Administrator Password &amp; Recovery Passcode
            </h2>
            <p className="font-body text-xs text-on-surface-variant mt-0.5">
              Update your dashboard password or issue a fresh recovery passcode for emergency sign-in.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-label text-xs font-medium mb-1">
              Current Password *
            </label>
            <input
              type="password"
              value={currentPasscode}
              onChange={(e) => setCurrentPasscode(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">
              New Password (optional)
            </label>
            <input
              type="password"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="Leave blank to keep current"
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block font-label text-xs font-medium mb-1">
              Custom Recovery Passcode (optional)
            </label>
            <input
              type="text"
              value={customRecovery}
              onChange={(e) => setCustomRecovery(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer self-start">
          <input
            type="checkbox"
            checked={regenerateRecovery}
            onChange={(e) => setRegenerateRecovery(e.target.checked)}
            className="w-4 h-4 accent-primary"
          />
          <span>Auto-generate a new high-entropy recovery passcode</span>
        </label>

        {issuedRecoveryCode && (
          <div className="bg-primary-container/60 border border-primary/30 rounded-xl p-4">
            <p className="font-label text-xs font-medium text-on-primary-container">
              New Recovery Passcode (save securely now):
            </p>
            <code className="font-mono text-base font-semibold text-primary mt-1 block select-all">
              {issuedRecoveryCode}
            </code>
          </div>
        )}

        {securityMessage && (
          <div className="bg-primary-container text-on-primary-container rounded-xl px-4 py-2.5 text-xs font-medium">
            {securityMessage}
          </div>
        )}
        {securityError && (
          <div className="bg-error-container text-on-error-container rounded-xl px-4 py-2.5 text-xs">
            {securityError}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="self-start min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success disabled:opacity-60"
        >
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          <span>Update Credentials</span>
        </button>
      </form>
    </div>
  );
}
