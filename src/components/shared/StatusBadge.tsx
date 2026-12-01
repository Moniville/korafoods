import { AlertCircle, CheckCircle2, Clock, CookingPot, Truck, XCircle } from 'lucide-react';
import type { EnquiryStatus, OrderStatus, PaymentStatus, QuotationStatus } from '../../types/domain';

type StatusValue = OrderStatus | PaymentStatus | EnquiryStatus | QuotationStatus;

export function StatusBadge({ status }: { status: StatusValue }) {
  const styles: Record<string, { bg: string; text: string; Icon: typeof Clock }> = {
    Pending: { bg: 'bg-warning-container', text: 'text-on-warning-container', Icon: Clock },
    Confirmed: { bg: 'bg-primary-container', text: 'text-on-primary-container', Icon: CheckCircle2 },
    Preparing: { bg: 'bg-warning-container', text: 'text-on-warning-container', Icon: CookingPot },
    'Ready for Pickup': { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', Icon: CheckCircle2 },
    'Out for Delivery': { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', Icon: Truck },
    Delivered: { bg: 'bg-success-container', text: 'text-on-success-container', Icon: CheckCircle2 },
    Completed: { bg: 'bg-success-container', text: 'text-on-success-container', Icon: CheckCircle2 },
    Cancelled: { bg: 'bg-error-container', text: 'text-on-error-container', Icon: XCircle },

    Paid: { bg: 'bg-success-container', text: 'text-on-success-container', Icon: CheckCircle2 },
    'Partially Paid': { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', Icon: Clock },
    Unpaid: { bg: 'bg-surface-container', text: 'text-on-surface-variant', Icon: AlertCircle },
    Failed: { bg: 'bg-error-container', text: 'text-on-error-container', Icon: XCircle },
    Refunded: { bg: 'bg-surface-container-high', text: 'text-on-surface-variant', Icon: AlertCircle },

    New: { bg: 'bg-warning-container', text: 'text-on-warning-container', Icon: Clock },
    'Under Review': { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', Icon: Clock },
    Contacted: { bg: 'bg-primary-container', text: 'text-on-primary-container', Icon: CheckCircle2 },
    'Quotation Prepared': { bg: 'bg-tertiary-container', text: 'text-on-tertiary-container', Icon: CheckCircle2 },
    'Quotation Sent': { bg: 'bg-primary-container', text: 'text-on-primary-container', Icon: CheckCircle2 },
    Accepted: { bg: 'bg-success-container', text: 'text-on-success-container', Icon: CheckCircle2 },
    Declined: { bg: 'bg-error-container', text: 'text-on-error-container', Icon: XCircle },
    Draft: { bg: 'bg-surface-container', text: 'text-on-surface-variant', Icon: Clock },
    Sent: { bg: 'bg-primary-container', text: 'text-on-primary-container', Icon: CheckCircle2 },
    Expired: { bg: 'bg-surface-container-high', text: 'text-on-surface-variant', Icon: AlertCircle },
  };

  const config = styles[status] ?? {
    bg: 'bg-surface-container',
    text: 'text-on-surface',
    Icon: Clock,
  };
  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${config.bg} ${config.text}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
