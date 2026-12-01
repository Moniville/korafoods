-- KORA Restaurant & Catering Platform — Reproducible Demo Seed Data
-- Clearly marked as prototype demonstration data (is_demo = TRUE)
-- Prices are in Nigerian Kobo (100 kobo = ₦1)

INSERT INTO public.business_settings (
  business_name, tagline, supporting_message, contact_phone, whatsapp_number,
  email, address, city, state, opening_hours, is_accepting_orders,
  deposit_percentage, minimum_order_kobo, default_delivery_fee_kobo
)
VALUES (
  'KORA',
  'A taste of Africa. A place for everyone.',
  'Good food brings us together.',
  '+234 800 567 2026',
  '2348005672026',
  'hello@korakitchen.example',
  '14 Tombia Extension, GRA Phase 2 (Demo Kitchen)',
  'Port Harcourt',
  'Rivers State',
  'Mon - Sun: 10:00 AM - 10:00 PM',
  TRUE,
  50,
  300000,
  150000
)
ON CONFLICT DO NOTHING;

INSERT INTO public.delivery_zones (name, city, fee_kobo, estimated_time, is_active) VALUES
  ('GRA Phase 1 & 2', 'Port Harcourt', 150000, '30-40 mins', TRUE),
  ('Old GRA & D-Line', 'Port Harcourt', 180000, '35-45 mins', TRUE),
  ('Peter Odili & Trans-Amadi', 'Port Harcourt', 200000, '40-50 mins', TRUE),
  ('Woji & Elelenwo', 'Port Harcourt', 220000, '45-55 mins', TRUE),
  ('Rumuokoro & Choba', 'Port Harcourt', 280000, '50-65 mins', TRUE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.categories (name, slug, description, display_order) VALUES
  ('Rice & Grains', 'rice-and-grains', 'Smoky party jollof, local ofada, coconut and fried rice classics.', 1),
  ('Soups & Swallows', 'soups-and-swallows', 'Slow-simmered traditional Nigerian soups paired with fresh swallows.', 2),
  ('Grills & Proteins', 'grills-and-proteins', 'Flame-charred chicken, beef suya, grilled tilapia and catfish pepper soup.', 3),
  ('Small Chops & Starters', 'small-chops-and-starters', 'Golden puff-puff, crispy samosas, spring rolls and peppered gizzard.', 4),
  ('Local Favourites', 'local-favourites', 'Comforting everyday Nigerian plates made fresh to order.', 5),
  ('African Specials', 'african-specials', 'Beloved dishes from Ghana, Senegal and East Africa.', 6),
  ('Desserts & Treats', 'desserts-and-treats', 'Handcrafted chin chin and chilled tropical parfaits.', 7),
  ('Drinks', 'drinks', 'House-brewed hibiscus zobo, creamy tiger nut milk, kunu and fresh juices.', 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.testimonials (author_name, author_role, quote, is_featured, is_demo) VALUES
  ('Tomiwa Adeyemi', 'Sample Customer · GRA Phase 2, Port Harcourt', 'The Ofada and ayamase tastes like Sunday lunch at home, packaged cleanly enough for a busy workday in GRA.', TRUE, TRUE),
  ('Ngozi Eze', 'Sample Corporate Client · Rivers State', 'KORA handled our 60-person quarterly summit effortlessly. Hot jollof, crisp small chops, and clear communication from quote to setup.', TRUE, TRUE),
  ('Chukwuma Nwosu', 'Sample Customer · Old GRA, Port Harcourt', 'Being able to order a Family Pack of Egusi and pounded yam with a 50% deposit makes weekend hosting so straightforward.', TRUE, TRUE);
