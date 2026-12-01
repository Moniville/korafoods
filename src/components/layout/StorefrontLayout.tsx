import { CheckCircle2, Menu, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { selectCartCount, selectCartSubtotalKobo, useCartStore } from '../../features/cart/useCartStore';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { formatNairaFromKobo } from '../../utils/currency';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { KoraImage } from '../shared/KoraImage';
import { KoraLogo } from '../shared/KoraLogo';

export function StorefrontLayout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    items,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    updateQuantity,
    removeItem,
    toastMessage,
    clearToast,
  } = useCartStore();

  const { data: settingsData } = usePublicSettingsQuery();
  const settings = settingsData?.settings;

  const cartCount = selectCartCount(items);
  const subtotalKobo = selectCartSubtotalKobo(items);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => clearToast(), 2600);
    return () => clearTimeout(t);
  }, [toastMessage, clearToast]);

  const navLinks = [
    { to: '/menu', label: 'Menu' },
    { to: '/catering', label: 'Catering' },
    { to: '/about', label: 'About KORA' },
    { to: '/track-order', label: 'Track Order' },
    { to: '/contact', label: 'Contact' },
  ];

  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsapp_number ?? '2348005672026',
    'Hello KORA Kitchen, I have an enquiry about your menu or catering services.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Navigation — Clean 3-zone header */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 h-16 md:h-20 flex items-center justify-between gap-4 md:gap-8">
          {/* Left: Mobile Drawer Toggle + Brand Wordmark */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Menu className="w-6 h-6" aria-hidden="true" />
            </button>
            <Link
              to="/"
              aria-label="KORA Home"
              className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded py-1"
            >
              <KoraLogo variant="integrated" size="md" />
            </Link>
          </div>

          {/* Center: Desktop Nav Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `font-label text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-1 ${
                    isActive
                      ? 'text-primary border-b-2 border-primary'
                      : 'text-on-surface hover:text-primary'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Cart & Primary Order Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping cart with ${cartCount} items`}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 bg-surface-container-lowest text-on-surface border border-outline-variant rounded-lg hover:border-primary transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingBag className="w-4 h-4 text-primary" aria-hidden="true" />
              <span className="hidden sm:inline font-label text-sm font-medium">Cart</span>
              <motion.span
                key={cartCount}
                initial={{ scale: 0.78 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                className="inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-primary text-on-primary font-mono text-xs tabular-nums"
              >
                {cartCount}
              </motion.span>
            </button>

            <Link
              to="/menu"
              className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium whitespace-nowrap shrink-0 hover:bg-success transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Order Now
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Mobile Sticky Bottom Cart Bar (compact, <= 15% viewport height) */}
      {cartCount > 0 && !['/cart', '/checkout'].includes(location.pathname) && (
        <div className="md:hidden sticky bottom-0 z-20 bg-surface-container-lowest border-t border-outline-variant px-4 py-2.5">
          <button
            type="button"
            onClick={openDrawer}
            className="w-full min-h-[44px] px-4 py-2.5 bg-primary text-on-primary rounded-lg flex items-center justify-between font-label text-sm font-medium"
          >
            <span>View Cart ({cartCount} {cartCount === 1 ? 'item' : 'items'})</span>
            <span className="font-mono tabular-nums">{formatNairaFromKobo(subtotalKobo)}</span>
          </button>
        </div>
      )}

      {/* Professional Footer */}
      <footer className="bg-surface-container-low border-t border-outline-variant mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex flex-col gap-3">
            <KoraLogo variant="integrated" size="md" showTagline />
            <p className="font-body text-xs text-on-surface-variant">
              Freshly prepared daily in Port Harcourt · Delivery, Pickup &amp; Catering.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-title text-base font-semibold text-on-surface">Visit &amp; Hours</h3>
            <p className="font-body text-sm text-on-surface-variant">
              {settings?.address ?? '14 Tombia Extension, GRA Phase 2, Port Harcourt'}
            </p>
            <p className="font-body text-sm text-on-surface-variant">
              {settings?.opening_hours ?? 'Mon – Sun: 10:00 AM – 10:00 PM'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-title text-base font-semibold text-on-surface">Explore</h3>
            <Link to="/menu" className="font-body text-sm text-primary hover:underline">
              Explore Menu
            </Link>
            <Link to="/catering" className="font-body text-sm text-primary hover:underline">
              Catering Services
            </Link>
            <Link to="/track-order" className="font-body text-sm text-primary hover:underline">
              Track Order Status
            </Link>
            <Link to="/about" className="font-body text-sm text-primary hover:underline">
              About KORA
            </Link>
            <Link to="/admin" className="font-body text-sm text-on-surface-variant hover:text-primary hover:underline">
              Admin Operations Portal
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-title text-base font-semibold text-on-surface">Talk to Us</h3>
            <p className="font-body text-sm text-on-surface-variant">
              Questions about dishes, allergies, or event catering?
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start px-4 py-2.5 min-h-[44px] bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp Support</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-charcoal/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-72 max-w-[85vw] bg-surface h-full border-r border-outline-variant p-6 flex flex-col gap-6"
            >
              <div className="flex items-center justify-between border-b border-outline-variant pb-4">
                <KoraLogo variant="integrated" size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-full hover:bg-surface-container"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-2">
                <Link to="/" className="py-3 px-3 rounded-lg font-label text-base hover:bg-surface-container">
                  Home
                </Link>
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="py-3 px-3 rounded-lg font-label text-base hover:bg-surface-container"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/cart"
                  className="py-3 px-3 rounded-lg font-label text-base hover:bg-surface-container"
                >
                  Shopping Cart ({cartCount})
                </Link>
                <Link
                  to="/admin"
                  className="py-3 px-3 rounded-lg font-label text-sm text-on-surface-variant hover:bg-surface-container mt-4 border-t border-outline-variant pt-4"
                >
                  Admin Dashboard
                </Link>
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Slide-over Cart Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-charcoal/40"
              onClick={closeDrawer}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full max-w-md bg-surface-container-lowest h-full border-l border-outline-variant flex flex-col shadow-2xl"
            >
            <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between">
              <div>
                <h2 className="font-headline text-2xl font-semibold text-on-surface">
                  Your Cart ({cartCount})
                </h2>
                <p className="font-body text-xs text-on-surface-variant">
                  Port Harcourt Delivery or Pickup
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart drawer"
                className="w-10 h-10 inline-flex items-center justify-center rounded-full hover:bg-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col divide-y divide-outline-variant">
              {items.length === 0 ? (
                <div className="py-16 text-center flex flex-col items-center gap-4">
                  <ShoppingBag className="w-10 h-10 text-outline" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-base font-semibold text-on-surface">
                      Your cart is empty
                    </p>
                    <p className="font-body text-sm text-on-surface-variant">
                      Explore freshly cooked Nigerian and African dishes to begin.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/menu');
                    }}
                    className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                items.map((item) => {
                  const addonsTotal = item.addons.reduce((s, a) => s + a.priceKobo, 0);
                  const lineTotal = (item.unitPriceKobo + addonsTotal) * item.quantity;
                  return (
                    <div key={item.cartKey} className="py-4 flex gap-3.5 items-start">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-outline-variant shrink-0">
                        <KoraImage src={item.imageUrl} alt={item.productName} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/menu/${item.productSlug}`}
                            onClick={closeDrawer}
                            className="font-title text-sm font-semibold text-on-surface hover:text-primary truncate"
                          >
                            {item.productName}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.cartKey)}
                            aria-label={`Remove ${item.productName}`}
                            className="text-on-surface-variant hover:text-error p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="font-body text-xs text-on-surface-variant mt-0.5">
                          {item.variantName}
                        </p>
                        {item.addons.length > 0 && (
                          <p className="font-body text-xs text-secondary mt-0.5">
                            + {item.addons.map((a) => a.name).join(', ')}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-outline-variant rounded-lg">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartKey, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 inline-flex items-center justify-center hover:bg-surface-container"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono text-xs px-2.5 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cartKey, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 inline-flex items-center justify-center hover:bg-surface-container"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-medium text-primary tabular-nums">
                            {formatNairaFromKobo(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-outline-variant bg-surface-container-low p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="font-body text-sm text-on-surface-variant">Subtotal</span>
                  <span className="font-mono text-lg font-semibold text-on-surface tabular-nums">
                    {formatNairaFromKobo(subtotalKobo)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="min-h-[44px] px-4 py-2.5 border border-primary text-primary bg-surface-container-lowest rounded-lg font-label text-sm font-medium flex items-center justify-center hover:bg-primary-container"
                  >
                    View Cart
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={closeDrawer}
                    className="min-h-[44px] px-4 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium flex items-center justify-center hover:bg-success"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
              </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 bg-charcoal text-soft-cream px-4 py-3 rounded-lg border border-outline flex items-center gap-2.5 shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4 text-warm-terracotta shrink-0" aria-hidden="true" />
            <span className="font-body text-sm">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
