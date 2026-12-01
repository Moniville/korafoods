import { useQueryClient } from '@tanstack/react-query';
import { Eye, Search, X } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAdminOrdersQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { Order, OrderStatus } from '../../types/domain';
import { formatNairaFromKobo } from '../../utils/currency';

const NEXT_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready for Pickup', 'Out for Delivery', 'Cancelled'],
  'Ready for Pickup': ['Delivered', 'Completed', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Completed', 'Cancelled'],
  Delivered: ['Completed'],
  Completed: [],
  Cancelled: [],
};

const ALL_STATUSES: ('All' | OrderStatus)[] = [
  'All',
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Completed',
  'Cancelled',
];

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading } = useAdminOrdersQuery(
    true,
    statusFilter === 'All' ? undefined : statusFilter,
    search.trim() || undefined
  );

  const orders = data?.orders ?? [];
  const selectedOrder: Order | undefined = orders.find((o) => o.id === selectedOrderId);

  const openOrder = (order: Order) => {
    setSelectedOrderId(order.id);
    setNotesDraft(order.operational_notes ?? '');
    setFeedback(null);
  };

  const invalidateOrders = async () => {
    await queryClient.invalidateQueries({ queryKey: ['kora', 'admin', 'orders'] });
    await queryClient.invalidateQueries({ queryKey: ['kora', 'admin', 'overview'] });
  };

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!selectedOrder) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      await koraApi.updateOrderStatus(selectedOrder.id, nextStatus, notesDraft);
      await invalidateOrders();
      setFeedback(`Order status updated to ${nextStatus}.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update status');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedOrder) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      await koraApi.updateOrderStatus(selectedOrder.id, selectedOrder.order_status, notesDraft);
      await invalidateOrders();
      setFeedback('Operational notes saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save notes');
    } finally {
      setBusyAction(false);
    }
  };

  const handlePaymentAction = async (action: 'mark_paid' | 'mark_refunded') => {
    if (!selectedOrder) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      await koraApi.recordAdminPaymentAction(selectedOrder.id, action);
      await invalidateOrders();
      setFeedback(
        action === 'mark_paid'
          ? 'Remaining balance marked as paid.'
          : 'Order marked as refunded.'
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update payment');
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search KORA ref, customer, phone..."
            className="w-full min-h-[44px] pl-10 pr-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {ALL_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full font-label text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-on-surface-variant">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-on-surface-variant">
            No orders match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low border-b border-outline-variant font-label text-xs text-on-surface-variant">
                <tr>
                  <th className="py-3.5 px-4">Reference</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Fulfilment</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-low/50">
                    <td className="py-3.5 px-4 font-mono font-medium text-primary whitespace-nowrap">
                      {order.order_reference}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-on-surface">{order.customer_name}</p>
                      <p className="text-xs text-on-surface-variant">{order.customer_phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant capitalize">
                      {order.fulfilment_type}
                      {order.delivery_zone_name ? ` · ${order.delivery_zone_name}` : ''}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold tabular-nums whitespace-nowrap">
                      {formatNairaFromKobo(order.total_kobo)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={order.payment_status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={order.order_status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openOrder(order)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-outline-variant hover:border-primary font-label text-xs font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setSelectedOrderId(null)}
          />
          <aside className="relative z-10 w-full max-w-xl bg-surface-container-lowest h-full border-l border-outline-variant flex flex-col overflow-y-auto">
            <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between sticky top-0 bg-surface-container-lowest z-10">
              <div>
                <p className="font-mono text-lg font-semibold text-primary">
                  {selectedOrder.order_reference}
                </p>
                <p className="font-body text-xs text-on-surface-variant">
                  Placed {new Date(selectedOrder.created_at).toLocaleString('en-NG')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Close order drawer"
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

              {/* Status & Transitions */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-label text-xs font-medium text-on-surface-variant">
                    Current Kitchen Status
                  </span>
                  <StatusBadge status={selectedOrder.order_status} />
                </div>

                {NEXT_TRANSITIONS[selectedOrder.order_status].length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant">
                    {NEXT_TRANSITIONS[selectedOrder.order_status].map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleStatusChange(nextSt)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg font-label text-xs font-medium disabled:opacity-50 ${
                          nextSt === 'Cancelled'
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-primary text-on-primary hover:bg-success'
                        }`}
                      >
                        Advance to {nextSt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer & Delivery */}
              <div className="text-sm space-y-1">
                <h3 className="font-title font-semibold text-on-surface">Customer &amp; Fulfilment</h3>
                <p>
                  {selectedOrder.customer_name} ·{' '}
                  <span className="font-mono">{selectedOrder.customer_phone}</span>
                </p>
                <p className="text-on-surface-variant capitalize">
                  {selectedOrder.fulfilment_type} ({selectedOrder.scheduled_for})
                </p>
                {selectedOrder.delivery_address && (
                  <p className="text-on-surface-variant">
                    {selectedOrder.delivery_address} ({selectedOrder.delivery_zone_name})
                  </p>
                )}
                {selectedOrder.customer_notes && (
                  <p className="text-secondary text-xs pt-1">
                    Customer note: {selectedOrder.customer_notes}
                  </p>
                )}
              </div>

              {/* Snapshot Items */}
              <div>
                <h3 className="font-title text-sm font-semibold text-on-surface mb-2">
                  Itemized Snapshot
                </h3>
                <ul className="divide-y divide-outline-variant text-sm border border-outline-variant rounded-xl px-4">
                  {selectedOrder.items.map((item) => (
                    <li key={item.id} className="py-3 flex justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {item.quantity}x {item.product_name_snapshot}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {item.selected_variant_snapshot}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums">
                        {formatNairaFromKobo(item.line_total_kobo)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Payment Control */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title font-semibold">Payment Status</span>
                  <StatusBadge status={selectedOrder.payment_status} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-on-surface-variant block">Total</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatNairaFromKobo(selectedOrder.total_kobo)}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-variant block">Paid</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatNairaFromKobo(selectedOrder.amount_paid_kobo)}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-variant block">Balance</span>
                    <span className="font-mono font-semibold text-secondary tabular-nums">
                      {formatNairaFromKobo(selectedOrder.outstanding_balance_kobo)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-variant">
                  {selectedOrder.outstanding_balance_kobo > 0 &&
                    selectedOrder.payment_status !== 'Refunded' && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handlePaymentAction('mark_paid')}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-primary text-on-primary font-label text-xs font-medium"
                      >
                        Mark Remaining Balance Paid
                      </button>
                    )}
                  {selectedOrder.amount_paid_kobo > 0 &&
                    selectedOrder.payment_status !== 'Refunded' && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handlePaymentAction('mark_refunded')}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-error font-label text-xs font-medium"
                      >
                        Record Refund
                      </button>
                    )}
                </div>
              </div>

              {/* Operational Notes */}
              <div className="flex flex-col gap-2">
                <label htmlFor="op-notes" className="font-label text-xs font-medium">
                  Operational Kitchen / Rider Notes
                </label>
                <textarea
                  id="op-notes"
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="w-full p-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleSaveNotes}
                  className="self-start min-h-[38px] px-4 py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:border-primary font-label text-xs font-medium"
                >
                  Save Notes
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
