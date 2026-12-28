import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { MongoClient, type Collection, type Db } from 'mongodb';
import { z } from 'zod';
import {
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_USERS,
  INITIAL_BOOKINGS,
  INITIAL_FLEET,
  INITIAL_LISTINGS,
  INITIAL_NOTIFICATIONS,
} from './src/data/seedData.ts';
import type {
  AppNotification,
  Booking,
  BookingStatus,
  FleetVehicle,
  ParkingListing,
  PlatformSettings,
  User,
} from './src/types/index.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');

// ---------------------------------------------------------------------------
// MongoDB Connection & Collections
// ---------------------------------------------------------------------------

interface StoredUser extends User {
  passwordHash?: string;
  passwordSalt?: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}

interface StoredNotification extends AppNotification {
  userId?: string | null;
}

interface StoredSettings extends PlatformSettings {
  _id: 'platform';
}

interface Collections {
  users: Collection<StoredUser>;
  sessions: Collection<StoredSession>;
  listings: Collection<ParkingListing>;
  bookings: Collection<Booking>;
  fleet: Collection<FleetVehicle>;
  notifications: Collection<StoredNotification>;
  settings: Collection<StoredSettings>;
}

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let cols: Collections | null = null;
let mongoStatus: 'disconnected' | 'connecting' | 'connected' | 'unconfigured' | 'error' =
  'unconfigured';

function sanitizeUser(user: StoredUser): User {
  const { passwordHash: _ph, passwordSalt: _ps, ...safe } = user;
  return safe;
}

function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, hash?: string, salt?: string): boolean {
  if (!hash || !salt) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function stripMongoId<T extends object>(doc: T): Omit<T, '_id'> {
  const clone = { ...(doc as Record<string, unknown>) };
  delete clone._id;
  return clone as Omit<T, '_id'>;
}

async function seedIfEmpty(c: Collections): Promise<void> {
  const [userCount, listingCount, bookingCount, fleetCount, notifCount, settingsDoc] =
    await Promise.all([
      c.users.countDocuments(),
      c.listings.countDocuments(),
      c.bookings.countDocuments(),
      c.fleet.countDocuments(),
      c.notifications.countDocuments(),
      c.settings.findOne({ _id: 'platform' }),
    ]);

  if (userCount === 0) {
    // Demo users are seeded without plaintext passwords.
    await c.users.insertMany(DEMO_USERS.map((u) => ({ ...u })));
  }
  if (listingCount === 0) {
    await c.listings.insertMany(INITIAL_LISTINGS.map((l) => ({ ...l })));
  }
  if (bookingCount === 0) {
    await c.bookings.insertMany(INITIAL_BOOKINGS.map((b) => ({ ...b })));
  }
  if (fleetCount === 0) {
    await c.fleet.insertMany(
      INITIAL_FLEET.map((f) => ({ ...f, ownerId: 'user-fleet' }))
    );
  }
  if (notifCount === 0) {
    await c.notifications.insertMany(
      INITIAL_NOTIFICATIONS.map((n) => ({ ...n, userId: null }))
    );
  }
  if (!settingsDoc) {
    await c.settings.insertOne({ _id: 'platform', ...DEFAULT_PLATFORM_SETTINGS });
  }
}

async function initMongo(): Promise<void> {
  const uri = (process.env.MONGODB_URI || '').trim();
  const dbName = (process.env.MONGODB_DB_NAME || 'parkly').trim() || 'parkly';

  if (!uri) {
    mongoStatus = 'unconfigured';
    console.log('[PARKLY API] MONGODB_URI not set — running in Demo Mode fallback.');
    return;
  }

  mongoStatus = 'connecting';
  try {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 7000,
    });
    await client.connect();
    await client.db(dbName).command({ ping: 1 });

    const db = client.db(dbName);
    const collections: Collections = {
      users: db.collection<StoredUser>('users'),
      sessions: db.collection<StoredSession>('sessions'),
      listings: db.collection<ParkingListing>('listings'),
      bookings: db.collection<Booking>('bookings'),
      fleet: db.collection<FleetVehicle>('fleet_vehicles'),
      notifications: db.collection<StoredNotification>('notifications'),
      settings: db.collection<StoredSettings>('settings'),
    };

    await Promise.all([
      collections.users.createIndex({ id: 1 }, { unique: true }),
      collections.users.createIndex({ email: 1 }, { unique: true }),
      collections.sessions.createIndex({ tokenHash: 1 }, { unique: true }),
      collections.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      collections.listings.createIndex({ id: 1 }, { unique: true }),
      collections.listings.createIndex({ city: 1, approvalStatus: 1 }),
      collections.bookings.createIndex({ id: 1 }, { unique: true }),
      collections.bookings.createIndex({ customerId: 1, createdAt: -1 }),
      collections.bookings.createIndex({ ownerId: 1, createdAt: -1 }),
      collections.fleet.createIndex({ id: 1 }, { unique: true }),
      collections.fleet.createIndex({ ownerId: 1 }),
      collections.notifications.createIndex({ id: 1 }, { unique: true }),
    ]);

    await seedIfEmpty(collections);

    mongoClient = client;
    mongoDb = db;
    cols = collections;
    mongoStatus = 'connected';
    console.log(`[PARKLY API] Connected to MongoDB database "${dbName}".`);
  } catch (err) {
    mongoStatus = 'error';
    const message = err instanceof Error ? err.message : 'Unknown connection error';
    console.error(`[PARKLY API] MongoDB connection failed: ${message}`);
  }
}

// ---------------------------------------------------------------------------
// Zod Validation Schemas
// ---------------------------------------------------------------------------

const vehicleTypeSchema = z.enum(['truck', 'bus', 'car', 'bike', 'commercial']);

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
  phone: z.string().trim().min(6).max(30),
  role: z.enum(['customer', 'owner', 'fleet']),
  city: z.string().trim().min(2).max(60).default('Bengaluru'),
  company: z.string().trim().max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

const demoLoginSchema = z.object({
  role: z.enum(['customer', 'owner', 'fleet']),
});

const setupAdminSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(100).optional(),
});

const createListingSchema = z.object({
  name: z.string().trim().min(3).max(140),
  city: z.string().trim().min(2).max(60),
  highway: z.string().trim().min(2).max(40),
  address: z.string().trim().min(4).max(240),
  coordinates: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  contactPhone: z.string().trim().min(5).max(30),
  contactEmail: z.string().trim().email().max(160),
  description: z.string().trim().min(5).max(1200),
  dimensions: z.string().trim().max(120),
  vehicleTypes: z.array(vehicleTypeSchema).min(1).max(5),
  capacityByType: z.object({
    truck: z.number().int().min(0).max(2000),
    bus: z.number().int().min(0).max(2000),
    car: z.number().int().min(0).max(2000),
    bike: z.number().int().min(0).max(2000),
    commercial: z.number().int().min(0).max(2000),
  }),
  totalCapacity: z.number().int().min(1).max(5000),
  availableSpaces: z.number().int().min(0).max(5000),
  pricing: z.object({
    hourly: z.number().min(0).max(100000),
    daily: z.number().min(0).max(500000),
    overnight: z.number().min(0).max(500000),
    commercialSurcharge: z.number().min(0).max(50000).default(0),
  }),
  operatingDays: z.array(z.string().trim().max(10)).min(1).max(7),
  operatingHours: z.string().trim().max(80),
  temporaryUnavailable: z.boolean().default(false),
  facilities: z.object({
    cctv: z.boolean(),
    security: z.boolean(),
    lighting: z.boolean(),
    restrooms: z.boolean(),
    restaurants: z.boolean(),
    water: z.boolean(),
    evCharging: z.boolean(),
    emergencyAssistance: z.boolean(),
  }),
  images: z.array(z.string().trim().max(400)).max(8).default([]),
  cancellationPolicy: z
    .string()
    .trim()
    .max(400)
    .default('Free cancellation up to 2 hours before arrival.'),
});

const patchListingSchema = z.object({
  name: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().min(5).max(1200).optional(),
  availableSpaces: z.number().int().min(0).max(5000).optional(),
  temporaryUnavailable: z.boolean().optional(),
  pricing: z
    .object({
      hourly: z.number().min(0).max(100000),
      daily: z.number().min(0).max(500000),
      overnight: z.number().min(0).max(500000),
      commercialSurcharge: z.number().min(0).max(50000).default(0),
    })
    .optional(),
  reported: z.boolean().optional(),
  reportReason: z.string().trim().max(300).optional(),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(800),
});

const createBookingSchema = z.object({
  parkingId: z.string().trim().min(2).max(100),
  vehicleType: vehicleTypeSchema,
  vehicleNumber: z.string().trim().min(2).max(60),
  slotLabels: z.array(z.string().trim().min(1).max(20)).min(1).max(50),
  quantity: z.number().int().min(1).max(50),
  arrivalTime: z.string().trim().min(4).max(60),
  departureTime: z.string().trim().min(4).max(60),
  durationHours: z.number().positive().max(720),
  paymentMode: z.string().trim().min(2).max(60),
  isFleetBooking: z.boolean().optional(),
});

const bookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'pending', 'completed', 'cancelled', 'rejected']),
});

const fleetVehicleSchema = z.object({
  registrationNumber: z.string().trim().min(3).max(30),
  type: vehicleTypeSchema,
  makeModel: z.string().trim().min(2).max(100),
  capacityTonsOrSeats: z.string().trim().min(1).max(50),
  driverName: z.string().trim().min(2).max(100),
  driverPhone: z.string().trim().min(5).max(30),
  status: z.enum(['active', 'parked', 'maintenance']).default('active'),
  lastHub: z.string().trim().max(120).optional(),
});

const patchFleetVehicleSchema = fleetVehicleSchema.partial();

const settingsSchema = z.object({
  serviceFeePercent: z.number().min(0).max(40).optional(),
  gstPercent: z.number().min(0).max(30).optional(),
  autoApproveVerifiedOwners: z.boolean().optional(),
  defaultCancellationHours: z.number().int().min(0).max(168).optional(),
  maintenanceBanner: z.boolean().optional(),
});

// ---------------------------------------------------------------------------
// Auth Middleware
// ---------------------------------------------------------------------------

interface AuthedRequest extends Request {
  user?: StoredUser;
  tokenHash?: string;
}

function safeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function createSession(c: Collections, userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  await c.sessions.insertOne({ tokenHash, userId, createdAt: now, expiresAt });
  return rawToken;
}

function requireDb(res: Response): Collections | null {
  if (!cols || mongoStatus !== 'connected') {
    res.status(503).json({
      error: 'MongoDB is not configured or unavailable on this server.',
      mode: 'demo',
    });
    return null;
  }
  return cols;
}

async function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): Promise<void> {
  if (!cols) {
    next();
    return;
  }
  const authHeader = req.header('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken || rawToken.length < 32) {
    next();
    return;
  }
  try {
    const tokenHash = hashToken(rawToken);
    const session = await cols.sessions.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });
    if (session) {
      const user = await cols.users.findOne({ id: session.userId });
      if (user && user.status === 'active') {
        req.user = user;
        req.tokenHash = tokenHash;
      }
    }
  } catch {
    // Ignore malformed token errors and treat as unauthenticated
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

function makeSafeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

function isValidStringId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{2,100}$/.test(id);
}

// ---------------------------------------------------------------------------
// Express App & API Routes
// ---------------------------------------------------------------------------

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(attachUser);

// Health & database status
app.get('/api/health', async (_req, res) => {
  let adminClaimed = true;
  if (cols && mongoStatus === 'connected') {
    const adminWithPwd = await cols.users.findOne({
      role: 'admin',
      passwordHash: { $exists: true, $ne: '' },
    });
    adminClaimed = Boolean(adminWithPwd) || Boolean(process.env.ADMIN_PASSCODE);
  }
  res.json({
    ok: true,
    database: mongoStatus,
    mode: mongoStatus === 'connected' ? 'mongodb' : 'demo',
    dbName: mongoDb?.databaseName ?? null,
    adminConfigured: adminClaimed,
  });
});

// ---- Auth ----
app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: sanitizeUser(req.user!) });
});

app.post('/api/auth/register', async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await c.users.findOne({ email });
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.password);
  const newUser: StoredUser = {
    id: makeSafeId('user'),
    name: parsed.data.name,
    email,
    phone: parsed.data.phone,
    role: parsed.data.role,
    city: parsed.data.city,
    company: parsed.data.company,
    joinedDate: new Date().toISOString().slice(0, 10),
    status: 'active',
    isDemoAccount: false,
    passwordHash: hash,
    passwordSalt: salt,
  };
  await c.users.insertOne(newUser);
  const token = await createSession(c, newUser.id);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const user = await c.users.findOne({ email });
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (user.status === 'suspended') {
    res.status(403).json({ error: 'This account has been suspended.' });
    return;
  }

  // Env ADMIN_PASSCODE overrides claimed admin hash if configured
  const envAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const isEnvAdminMatch =
    user.role === 'admin' &&
    envAdminPasscode.length > 0 &&
    parsed.data.password.length === envAdminPasscode.length &&
    crypto.timingSafeEqual(
      Buffer.from(parsed.data.password),
      Buffer.from(envAdminPasscode)
    );

  if (!isEnvAdminMatch && !verifyPassword(parsed.data.password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = await createSession(c, user.id);
  res.json({ token, user: sanitizeUser(user) });
});

// One-time admin password claim route (locks once passwordHash exists or ADMIN_PASSCODE is set)
app.post('/api/auth/setup-admin', async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  if ((process.env.ADMIN_PASSCODE || '').trim()) {
    res.status(403).json({ error: 'Admin password is managed by server environment configuration.' });
    return;
  }
  const existingClaimed = await c.users.findOne({
    role: 'admin',
    passwordHash: { $exists: true, $ne: '' },
  });
  if (existingClaimed) {
    res.status(403).json({ error: 'Admin account has already been configured.' });
    return;
  }
  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid email and a password of at least 8 characters.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.password);
  const email = parsed.data.email.toLowerCase();
  const seededAdmin = await c.users.findOne({ role: 'admin' });
  let adminUser: StoredUser;
  if (seededAdmin) {
    await c.users.updateOne(
      { id: seededAdmin.id },
      {
        $set: {
          email,
          name: parsed.data.name || seededAdmin.name,
          passwordHash: hash,
          passwordSalt: salt,
          status: 'active',
        },
      }
    );
    adminUser = (await c.users.findOne({ id: seededAdmin.id }))!;
  } else {
    adminUser = {
      id: 'user-admin',
      name: parsed.data.name || 'PARKLY Admin',
      email,
      phone: '+91 99401 11208',
      role: 'admin',
      city: 'Chennai',
      company: 'PARKLY Operations',
      joinedDate: new Date().toISOString().slice(0, 10),
      status: 'active',
      isDemoAccount: false,
      passwordHash: hash,
      passwordSalt: salt,
    };
    await c.users.insertOne(adminUser);
  }
  const token = await createSession(c, adminUser.id);
  res.status(201).json({ token, user: sanitizeUser(adminUser) });
});

// Non-privileged demo role login for instant marketplace exploration
app.post('/api/auth/demo', async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = demoLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Select a valid demo role (customer, owner, or fleet).' });
    return;
  }
  const user = await c.users.findOne({ role: parsed.data.role, isDemoAccount: true });
  if (!user) {
    res.status(404).json({ error: 'Demo account not found.' });
    return;
  }
  const token = await createSession(c, user.id);
  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', async (req: AuthedRequest, res) => {
  if (cols && req.tokenHash) {
    await cols.sessions.deleteOne({ tokenHash: req.tokenHash });
  }
  res.json({ ok: true });
});

// ---- Users (Admin / Self) ----
app.get('/api/users', requireAuth, requireAdmin, async (_req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const docs = await c.users.find().toArray();
  res.json({ users: docs.map((d) => sanitizeUser(stripMongoId(d) as StoredUser)) });
});

app.patch('/api/users/me', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const schema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().min(5).max(30).optional(),
    city: z.string().trim().min(2).max(60).optional(),
    company: z.string().trim().max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile fields.' });
    return;
  }
  await c.users.updateOne({ id: req.user!.id }, { $set: parsed.data });
  const updated = await c.users.findOne({ id: req.user!.id });
  res.json({ user: updated ? sanitizeUser(updated) : sanitizeUser(req.user!) });
});

app.patch('/api/users/:id', requireAuth, requireAdmin, async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }
  const schema = z.object({
    status: z.enum(['active', 'suspended']).optional(),
    role: z.enum(['customer', 'owner', 'fleet', 'admin']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid user update payload.' });
    return;
  }
  await c.users.updateOne({ id }, { $set: parsed.data });
  const updated = await c.users.findOne({ id });
  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: sanitizeUser(updated) });
});

// ---- Listings ----
app.get('/api/listings', async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const isAdmin = req.user?.role === 'admin';
  const filter: Record<string, unknown> = {};
  if (!isAdmin) {
    if (req.user) {
      filter.$or = [{ approvalStatus: 'approved' }, { ownerId: req.user.id }];
    } else {
      filter.approvalStatus = 'approved';
    }
  }
  if (typeof req.query.city === 'string' && req.query.city !== 'all' && req.query.city.trim()) {
    filter.city = req.query.city.trim();
  }
  if (
    typeof req.query.vehicleType === 'string' &&
    ['truck', 'bus', 'car', 'bike', 'commercial'].includes(req.query.vehicleType)
  ) {
    filter.vehicleTypes = req.query.vehicleType;
  }
  const docs = await c.listings.find(filter).sort({ createdAt: -1 }).toArray();
  res.json({ listings: docs.map((d) => stripMongoId(d)) });
});

app.post('/api/listings', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = createListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid listing payload.' });
    return;
  }
  const cleanImages = parsed.data.images.filter(safeImageUrl);
  const settings = await c.settings.findOne({ _id: 'platform' });
  const listing: ParkingListing = {
    ...parsed.data,
    images: cleanImages,
    id: makeSafeId('pk'),
    ownerId: req.user!.id,
    ownerName: req.user!.name,
    rating: 4.5,
    reviewCount: 0,
    reviews: [],
    approvalStatus:
      req.user!.role === 'admin' || settings?.autoApproveVerifiedOwners ? 'approved' : 'pending',
    isSampleData: false,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  await c.listings.insertOne(listing);
  await c.notifications.insertOne({
    id: makeSafeId('notif'),
    title: 'New Parking Space Published',
    message: `${listing.name} (${listing.city}) was submitted.`,
    timestamp: 'Just now',
    read: false,
    type: 'approval',
    targetPage: 'explore',
    userId: req.user!.id,
  });
  res.status(201).json({ listing });
});

app.patch('/api/listings/:id', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid listing ID.' });
    return;
  }
  const existing = await c.listings.findOne({ id });
  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  const parsed = patchListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update fields.' });
    return;
  }
  const isOwnerOrAdmin = req.user!.role === 'admin' || existing.ownerId === req.user!.id;
  if (!isOwnerOrAdmin) {
    // Allow non-owners only to report a listing
    if (parsed.data.reported !== true) {
      res.status(403).json({ error: 'Not authorized to modify this listing.' });
      return;
    }
    await c.listings.updateOne(
      { id },
      { $set: { reported: true, reportReason: parsed.data.reportReason || 'Flagged by user' } }
    );
  } else {
    const safeUpdate: Partial<ParkingListing> = { ...parsed.data };
    if (typeof safeUpdate.availableSpaces === 'number') {
      safeUpdate.availableSpaces = Math.min(existing.totalCapacity, Math.max(0, safeUpdate.availableSpaces));
    }
    await c.listings.updateOne({ id }, { $set: safeUpdate });
  }
  const updated = await c.listings.findOne({ id });
  res.json({ listing: updated ? stripMongoId(updated) : null });
});

app.patch('/api/listings/:id/approval', requireAuth, requireAdmin, async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid listing ID.' });
    return;
  }
  const schema = z.object({ approvalStatus: z.enum(['approved', 'pending', 'rejected']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid approval status.' });
    return;
  }
  const result = await c.listings.findOneAndUpdate(
    { id },
    { $set: { approvalStatus: parsed.data.approvalStatus } },
    { returnDocument: 'after' }
  );
  if (!result) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  res.json({ listing: stripMongoId(result) });
});

app.delete('/api/listings/:id', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid listing ID.' });
    return;
  }
  const existing = await c.listings.findOne({ id });
  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (req.user!.role !== 'admin' && existing.ownerId !== req.user!.id) {
    res.status(403).json({ error: 'Not authorized to delete this listing.' });
    return;
  }
  await c.listings.deleteOne({ id });
  res.json({ ok: true });
});

app.post('/api/listings/:id/reviews', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid listing ID.' });
    return;
  }
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a rating (1-5) and comment.' });
    return;
  }
  const existing = await c.listings.findOne({ id });
  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  const review = {
    id: makeSafeId('rev'),
    author: req.user!.name,
    role: req.user!.role === 'fleet' ? 'Fleet Operator' : 'Highway Traveller',
    rating: parsed.data.rating,
    date: new Date().toISOString().slice(0, 10),
    comment: parsed.data.comment,
  };
  const nextCount = existing.reviewCount + 1;
  const nextRating = Number(
    ((existing.rating * existing.reviewCount + parsed.data.rating) / nextCount).toFixed(1)
  );
  await c.listings.updateOne(
    { id },
    {
      $push: { reviews: { $each: [review], $position: 0 } },
      $set: { reviewCount: nextCount, rating: nextRating },
    }
  );
  const updated = await c.listings.findOne({ id });
  res.status(201).json({ listing: updated ? stripMongoId(updated) : null });
});

// ---- Bookings ----
app.get('/api/bookings', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  let filter: Record<string, unknown>;
  if (req.user!.role === 'admin') {
    filter = {};
  } else if (req.user!.role === 'owner') {
    filter = { $or: [{ customerId: req.user!.id }, { ownerId: req.user!.id }] };
  } else {
    filter = { customerId: req.user!.id };
  }
  const docs = await c.bookings.find(filter).sort({ createdAt: -1 }).toArray();
  res.json({ bookings: docs.map((d) => stripMongoId(d)) });
});

app.post('/api/bookings', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking request.' });
    return;
  }
  const { parkingId, quantity, durationHours, vehicleType } = parsed.data;
  // Atomically reserve capacity so concurrent requests cannot overbook
  const listing = await c.listings.findOneAndUpdate(
    {
      id: parkingId,
      approvalStatus: 'approved',
      temporaryUnavailable: { $ne: true },
      availableSpaces: { $gte: quantity },
    },
    { $inc: { availableSpaces: -quantity } },
    { returnDocument: 'after' }
  );
  if (!listing) {
    res.status(409).json({ error: 'Requested bays are no longer available at this location.' });
    return;
  }

  const settings = (await c.settings.findOne({ _id: 'platform' })) ?? DEFAULT_PLATFORM_SETTINGS;
  const hourly = listing.pricing.hourly;
  const daily = listing.pricing.daily;
  const baseUnit =
    durationHours >= 24
      ? Math.floor(durationHours / 24) * daily + Math.ceil(durationHours % 24) * hourly
      : durationHours * hourly;
  const surcharge =
    vehicleType === 'truck' || vehicleType === 'commercial' || vehicleType === 'bus'
      ? listing.pricing.commercialSurcharge
      : 0;
  const pricePerUnit = Math.round(baseUnit + surcharge);
  const subtotal = pricePerUnit * quantity;
  const serviceFee = Math.round((subtotal * settings.serviceFeePercent) / 100);
  const gst = Math.round(((subtotal + serviceFee) * settings.gstPercent) / 100);
  const totalAmount = subtotal + serviceFee + gst;

  const booking: Booking = {
    id: `PKL-${Math.floor(100000 + crypto.randomInt(0, 899999))}`,
    parkingId: listing.id,
    parkingName: listing.name,
    parkingCity: listing.city,
    parkingHighway: listing.highway,
    ownerId: listing.ownerId,
    customerId: req.user!.id,
    customerName: req.user!.name,
    customerPhone: req.user!.phone,
    vehicleType,
    vehicleNumber: parsed.data.vehicleNumber,
    slotLabels: parsed.data.slotLabels,
    quantity,
    arrivalTime: parsed.data.arrivalTime,
    departureTime: parsed.data.departureTime,
    durationHours,
    pricePerUnit,
    subtotal,
    serviceFee,
    gst,
    totalAmount,
    status: 'confirmed',
    paymentMode: parsed.data.paymentMode,
    paymentStatus: 'demo-paid',
    createdAt: new Date().toISOString(),
    isFleetBooking: parsed.data.isFleetBooking,
  };

  await c.bookings.insertOne(booking);
  await c.notifications.insertOne({
    id: makeSafeId('notif'),
    title: `Booking Confirmed · ${booking.id}`,
    message: `${booking.quantity} bay(s) reserved at ${booking.parkingName}.`,
    timestamp: 'Just now',
    read: false,
    type: booking.isFleetBooking ? 'fleet' : 'booking',
    targetPage: booking.isFleetBooking ? 'fleet-dashboard' : 'customer-dashboard',
    userId: req.user!.id,
  });

  res.status(201).json({ booking, availableSpaces: listing.availableSpaces });
});

app.patch('/api/bookings/:id/status', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid booking ID.' });
    return;
  }
  const parsed = bookingStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking status.' });
    return;
  }
  const existing = await c.bookings.findOne({ id });
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  const listing = await c.listings.findOne({ id: existing.parkingId });
  const isAdmin = req.user!.role === 'admin';
  const isBookingOwner = existing.customerId === req.user!.id;
  const isListingOwner = Boolean(listing && listing.ownerId === req.user!.id);

  if (!isAdmin && !isBookingOwner && !isListingOwner) {
    res.status(403).json({ error: 'Not authorized to update this booking.' });
    return;
  }
  const nextStatus: BookingStatus = parsed.data.status;
  if (!isAdmin && !isListingOwner && isBookingOwner && nextStatus !== 'cancelled') {
    res.status(403).json({ error: 'Customers may only cancel their bookings.' });
    return;
  }

  const wasReleased = existing.status === 'cancelled' || existing.status === 'rejected';
  const shouldRelease = nextStatus === 'cancelled' || nextStatus === 'rejected';

  await c.bookings.updateOne(
    { id },
    {
      $set: {
        status: nextStatus,
        paymentStatus: shouldRelease ? 'refunded' : existing.paymentStatus,
      },
    }
  );
  if (!wasReleased && shouldRelease && listing) {
    const restored = Math.min(listing.totalCapacity, listing.availableSpaces + existing.quantity);
    await c.listings.updateOne({ id: listing.id }, { $set: { availableSpaces: restored } });
  }
  const updated = await c.bookings.findOne({ id });
  res.json({ booking: updated ? stripMongoId(updated) : null });
});

// ---- Fleet Vehicles ----
app.get('/api/fleet', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const filter = req.user!.role === 'admin' ? {} : { ownerId: req.user!.id };
  const docs = await c.fleet.find(filter).toArray();
  res.json({ fleetVehicles: docs.map((d) => stripMongoId(d)) });
});

app.post('/api/fleet', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = fleetVehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid vehicle details.' });
    return;
  }
  const vehicle: FleetVehicle = {
    ...parsed.data,
    id: makeSafeId('fv'),
    ownerId: req.user!.id,
  };
  await c.fleet.insertOne(vehicle);
  res.status(201).json({ vehicle: stripMongoId(vehicle) });
});

app.patch('/api/fleet/:id', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid vehicle ID.' });
    return;
  }
  const existing = await c.fleet.findOne({ id });
  if (!existing) {
    res.status(404).json({ error: 'Vehicle not found.' });
    return;
  }
  if (req.user!.role !== 'admin' && existing.ownerId !== req.user!.id) {
    res.status(403).json({ error: 'Not authorized to update this vehicle.' });
    return;
  }
  const parsed = patchFleetVehicleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid vehicle patch.' });
    return;
  }
  await c.fleet.updateOne({ id }, { $set: parsed.data });
  const updated = await c.fleet.findOne({ id });
  res.json({ vehicle: updated ? stripMongoId(updated) : null });
});

app.delete('/api/fleet/:id', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid vehicle ID.' });
    return;
  }
  const existing = await c.fleet.findOne({ id });
  if (!existing) {
    res.status(404).json({ error: 'Vehicle not found.' });
    return;
  }
  if (req.user!.role !== 'admin' && existing.ownerId !== req.user!.id) {
    res.status(403).json({ error: 'Not authorized to remove this vehicle.' });
    return;
  }
  await c.fleet.deleteOne({ id });
  res.json({ ok: true });
});

// ---- Notifications ----
app.get('/api/notifications', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const filter =
    req.user!.role === 'admin'
      ? {}
      : { $or: [{ userId: req.user!.id }, { userId: null }] };
  const docs = await c.notifications.find(filter).limit(30).toArray();
  res.json({ notifications: docs.map((d) => stripMongoId(d)) });
});

app.post('/api/notifications/read-all', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const filter =
    req.user!.role === 'admin'
      ? {}
      : { $or: [{ userId: req.user!.id }, { userId: null }] };
  await c.notifications.updateMany(filter, { $set: { read: true } });
  res.json({ ok: true });
});

app.post('/api/notifications/:id/read', requireAuth, async (req: AuthedRequest, res) => {
  const c = requireDb(res);
  if (!c) return;
  const id = String(req.params.id);
  if (!isValidStringId(id)) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  const filter =
    req.user!.role === 'admin'
      ? { id }
      : { id, $or: [{ userId: req.user!.id }, { userId: null }] };
  await c.notifications.updateOne(filter, { $set: { read: true } });
  res.json({ ok: true });
});

// ---- Settings ----
app.get('/api/settings', async (_req, res) => {
  if (!cols || mongoStatus !== 'connected') {
    res.json({ settings: DEFAULT_PLATFORM_SETTINGS, mode: 'demo' });
    return;
  }
  const doc = await cols.settings.findOne({ _id: 'platform' });
  res.json({ settings: doc ? stripMongoId(doc) : DEFAULT_PLATFORM_SETTINGS, mode: 'mongodb' });
});

app.patch('/api/settings', requireAuth, requireAdmin, async (req, res) => {
  const c = requireDb(res);
  if (!c) return;
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid settings update.' });
    return;
  }
  await c.settings.updateOne(
    { _id: 'platform' },
    { $set: parsed.data },
    { upsert: true }
  );
  const updated = await c.settings.findOne({ _id: 'platform' });
  res.json({ settings: updated ? stripMongoId(updated) : DEFAULT_PLATFORM_SETTINGS });
});

// Unknown /api route -> JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Global error guard (never leak stack traces)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[PARKLY API] Unhandled error:', err instanceof Error ? err.message : 'Unknown');
  if (!res.headersSent) {
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// ---------------------------------------------------------------------------
// Mount Vite (dev) or Serve dist/ (prod)
// ---------------------------------------------------------------------------

async function start(): Promise<void> {
  await initMongo();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PARKLY] Server listening on http://localhost:${PORT} (${mongoStatus}, ${isProduction ? 'production' : 'development'})`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[PARKLY] Received ${signal}, shutting down...`);
    server.close(async () => {
      if (mongoClient) await mongoClient.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
}

void start();
