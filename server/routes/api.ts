import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  generateRecoveryCode,
  hashPasscode,
  isEnvPasscodeConfigured,
  isEnvRecoveryConfigured,
  requireAdmin,
  signAdminToken,
  verifyAdminPasscode,
  verifyAdminRecoveryCode,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import { getSupabaseAdminClient } from '../lib/supabaseAdmin.js';
import { KoraStore } from '../services/store.js';
import {
  adminPaymentActionSchema,
  businessSettingsUpdateSchema,
  cateringEnquirySchema,
  contactMessageSchema,
  createOrderSchema,
  deliveryZoneSchema,
  orderLookupSchema,
  orderStatusUpdateSchema,
  productUpsertSchema,
  quotationUpsertSchema,
  simulatePaymentSchema,
} from '../validators/schemas.js';

export const apiRouter = express.Router();

// Simple in-memory rate limiter for sensitive mutation endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WebP images are permitted.'));
      return;
    }
    cb(null, true);
  },
});

// ============================================================================
// PUBLIC ROUTES
// ============================================================================

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    supabaseConnected: KoraStore.isSupabaseActive(),
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/menu', async (_req: Request, res: Response) => {
  try {
    const data = await KoraStore.getMenuData();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.get('/menu/:slug', async (req: Request, res: Response) => {
  try {
    const product = await KoraStore.getProductBySlug(String(req.params.slug));
    if (!product) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.get('/settings', async (_req: Request, res: Response) => {
  try {
    const data = await KoraStore.getPublicSettings();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post('/orders', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`orders:${clientIp}`, 20, 60_000)) {
    res.status(429).json({ error: 'Too many order requests. Please wait a moment.' });
    return;
  }

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid checkout details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const order = await KoraStore.createOrder(parsed.data);
    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.post('/payments/simulate', async (req: Request, res: Response) => {
  const parsed = simulatePaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payment simulation payload.' });
    return;
  }

  try {
    const order = await KoraStore.simulateOrderPayment(parsed.data);
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.post('/orders/lookup', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`lookup:${clientIp}`, 25, 60_000)) {
    res.status(429).json({ error: 'Too many lookup attempts. Please wait a minute.' });
    return;
  }

  const parsed = orderLookupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Provide both order reference and phone number.' });
    return;
  }

  try {
    const order = await KoraStore.lookupOrder(parsed.data.reference, parsed.data.phone);
    if (!order) {
      res.status(404).json({
        error: 'No order matched that reference and phone number. Check your details and try again.',
      });
      return;
    }
    res.json({ order });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.post('/catering/enquiries', async (req: Request, res: Response) => {
  const parsed = cateringEnquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check your catering enquiry details.',
      issues: parsed.error.issues,
    });
    return;
  }

  try {
    const enquiry = await KoraStore.createCateringEnquiry(parsed.data);
    res.status(201).json({ enquiry });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.post('/contact', async (req: Request, res: Response) => {
  const parsed = contactMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all required fields.' });
    return;
  }
  try {
    const record = await KoraStore.createContactMessage(parsed.data);
    res.status(201).json({ message: record });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// ============================================================================
// ADMIN AUTHENTICATION ROUTES
// ============================================================================

apiRouter.get('/admin/auth/status', (_req: Request, res: Response) => {
  const hasEnvPasscode = isEnvPasscodeConfigured();
  const hasClaimedHash = Boolean(KoraStore.getAdminCredentialHash());
  const hasRecoveryCode =
    Boolean(KoraStore.getAdminRecoveryHash()) || isEnvRecoveryConfigured();
  res.json({
    needsInitialSetup: !hasEnvPasscode && !hasClaimedHash,
    envPasscodeActive: hasEnvPasscode,
    hasRecoveryCode,
    supabaseConfigured: KoraStore.isSupabaseActive(),
  });
});

apiRouter.post('/admin/auth/claim', (req: Request, res: Response) => {
  if (isEnvPasscodeConfigured() || KoraStore.getAdminCredentialHash()) {
    res.status(409).json({ error: 'Administrator credentials are already configured.' });
    return;
  }

  const schema = z.object({
    passcode: z.string().trim().min(6, 'Password must be at least 6 characters').max(128),
    recoveryPasscode: z
      .string()
      .trim()
      .min(6, 'Recovery passcode must be at least 6 characters')
      .max(128)
      .or(z.literal(''))
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    return;
  }

  const rawRecovery =
    parsed.data.recoveryPasscode && parsed.data.recoveryPasscode.length >= 6
      ? parsed.data.recoveryPasscode
      : generateRecoveryCode();

  const passwordHash = hashPasscode(parsed.data.passcode);
  const recoveryHash = hashPasscode(rawRecovery);
  KoraStore.setAdminCredentials(passwordHash, recoveryHash);

  const token = signAdminToken({ role: 'admin', sub: 'local-admin' });
  res.status(201).json({ token, role: 'admin', recoveryPasscode: rawRecovery });
});

apiRouter.post('/admin/auth/login', (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`admin-login:${clientIp}`, 15, 60_000)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait a minute.' });
    return;
  }

  const schema = z.object({ passcode: z.string().min(1, 'Enter your administrator password') });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Password is required.' });
    return;
  }

  if (!verifyAdminPasscode(parsed.data.passcode)) {
    res.status(401).json({ error: 'Incorrect administrator password.' });
    return;
  }

  const token = signAdminToken({ role: 'admin', sub: 'local-admin' });
  res.json({ token, role: 'admin' });
});

apiRouter.post('/admin/auth/recover', (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`admin-recover:${clientIp}`, 10, 60_000)) {
    res.status(429).json({ error: 'Too many recovery attempts. Please wait a minute.' });
    return;
  }

  const schema = z.object({
    recoveryPasscode: z.string().trim().min(6, 'Enter your recovery passcode').max(128),
    newPasscode: z.string().trim().min(6, 'New password must be at least 6 characters').max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid recovery request.' });
    return;
  }

  if (!verifyAdminRecoveryCode(parsed.data.recoveryPasscode)) {
    res.status(401).json({ error: 'Invalid recovery passcode.' });
    return;
  }

  const nextRecovery = generateRecoveryCode();
  KoraStore.setAdminCredentials(hashPasscode(parsed.data.newPasscode), hashPasscode(nextRecovery));

  const token = signAdminToken({ role: 'admin', sub: 'local-admin' });
  res.json({ token, role: 'admin', recoveryPasscode: nextRecovery });
});

apiRouter.post('/admin/auth/security', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    currentPasscode: z.string().min(1, 'Current password is required'),
    newPasscode: z
      .string()
      .trim()
      .min(6, 'New password must be at least 6 characters')
      .max(128)
      .or(z.literal(''))
      .optional(),
    customRecoveryPasscode: z
      .string()
      .trim()
      .min(6, 'Recovery passcode must be at least 6 characters')
      .max(128)
      .or(z.literal(''))
      .optional(),
    regenerateRecovery: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid security update.' });
    return;
  }

  if (!verifyAdminPasscode(parsed.data.currentPasscode)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const nextPasswordHash =
    parsed.data.newPasscode && parsed.data.newPasscode.length >= 6
      ? hashPasscode(parsed.data.newPasscode)
      : KoraStore.getAdminCredentialHash() || hashPasscode(parsed.data.currentPasscode);

  let issuedRecovery: string | null = null;
  let nextRecoveryHash: string | undefined;

  if (parsed.data.customRecoveryPasscode && parsed.data.customRecoveryPasscode.length >= 6) {
    issuedRecovery = parsed.data.customRecoveryPasscode;
    nextRecoveryHash = hashPasscode(issuedRecovery);
  } else if (parsed.data.regenerateRecovery) {
    issuedRecovery = generateRecoveryCode();
    nextRecoveryHash = hashPasscode(issuedRecovery);
  }

  KoraStore.setAdminCredentials(nextPasswordHash, nextRecoveryHash);

  res.json({
    updated: true,
    recoveryPasscode: issuedRecovery,
  });
});

// ============================================================================
// PROTECTED ADMIN ROUTES
// ============================================================================

apiRouter.get('/admin/overview', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const summary = await KoraStore.getAdminDashboardSummary();
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.get('/admin/orders', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const orders = await KoraStore.listOrders({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
    });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.patch('/admin/orders/:id/status', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = orderStatusUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status update.' });
    return;
  }
  try {
    const order = await KoraStore.updateOrderStatus(
      String(req.params.id),
      parsed.data.orderStatus,
      parsed.data.operationalNotes
    );
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.post('/admin/orders/:id/payment', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = adminPaymentActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment action.' });
    return;
  }
  try {
    const order = await KoraStore.recordAdminPaymentAction(
      String(req.params.id),
      parsed.data.action,
      parsed.data.note
    );
    res.json({ order });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.post('/admin/products', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = productUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid dish data.' });
    return;
  }
  try {
    const product = await KoraStore.upsertProduct(null, parsed.data);
    res.status(201).json({ product });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.put('/admin/products/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = productUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid dish data.' });
    return;
  }
  try {
    const product = await KoraStore.upsertProduct(String(req.params.id), parsed.data);
    res.json({ product });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.delete('/admin/products/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await KoraStore.deleteProduct(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

apiRouter.post(
  '/admin/upload',
  requireAdmin,
  upload.single('image'),
  async (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No valid image file uploaded.' });
      return;
    }

    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    const ext = extMap[file.mimetype];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }

    const fileName = `kora-${crypto.randomUUID()}${ext}`;

    // Upload to Supabase Storage when configured
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      try {
        const { error: uploadErr } = await supabase.storage
          .from('menu-images')
          .upload(fileName, file.buffer, { contentType: file.mimetype, upsert: false });
        if (!uploadErr) {
          const { data: urlData } = supabase.storage.from('menu-images').getPublicUrl(fileName);
          res.status(201).json({ url: urlData.publicUrl });
          return;
        }
      } catch {
        // Fall through to local uploads directory
      }
    }

    const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const targetPath = path.resolve(uploadsDir, fileName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, file.buffer);
    res.status(201).json({ url: `/uploads/${fileName}` });
  }
);

apiRouter.get('/admin/catering', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const enquiries = await KoraStore.listCateringEnquiries();
    res.json({ enquiries });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.patch('/admin/catering/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const schema = z.object({
    enquiryStatus: z
      .enum([
        'New',
        'Under Review',
        'Contacted',
        'Quotation Prepared',
        'Quotation Sent',
        'Accepted',
        'Declined',
        'Completed',
      ])
      .optional(),
    internalNotes: z.string().trim().max(1000).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid catering enquiry update.' });
    return;
  }
  try {
    const enquiry = await KoraStore.updateCateringEnquiry(String(req.params.id), parsed.data);
    res.json({ enquiry });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.put('/admin/catering/:id/quotation', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = quotationUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation details.' });
    return;
  }
  try {
    const enquiry = await KoraStore.upsertCateringQuotation(String(req.params.id), parsed.data);
    res.json({ enquiry });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.get('/admin/settings', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const data = await KoraStore.getAdminSettingsFull();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

apiRouter.put('/admin/settings', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = businessSettingsUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
    return;
  }
  try {
    const settings = await KoraStore.updateBusinessSettings(parsed.data);
    res.json({ settings });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.post('/admin/delivery-zones', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = deliveryZoneSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid delivery zone.' });
    return;
  }
  try {
    const zone = await KoraStore.upsertDeliveryZone(null, parsed.data);
    res.status(201).json({ zone });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

apiRouter.put('/admin/delivery-zones/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = deliveryZoneSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid delivery zone.' });
    return;
  }
  try {
    const zone = await KoraStore.upsertDeliveryZone(String(req.params.id), parsed.data);
    res.json({ zone });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});
