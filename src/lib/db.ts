import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { UserRole } from "./auth";
import { VEHICLES, Vehicle } from "./vehicles";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  dateOfBirth?: string;
  createdAt: string;
}

export type BookingStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED" | "CANCELLED" | "CONFIRMED";

export interface BookingRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userPhone: string;
  vehicleId: string;
  vehicleName: string;
  preferredDate: string;
  preferredTime: string;
  driverLicenseNumber: string;
  specialRequests?: string;
  status: BookingStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
}

export interface AuditLogRecord {
  id: string;
  timestamp: string;
  actorEmail: string;
  actorRole: string;
  action:
    | "LOGIN"
    | "LOGOUT"
    | "SIGNUP"
    | "BOOKING_CREATED"
    | "BOOKING_APPROVED"
    | "BOOKING_REJECTED"
    | "BOOKING_CANCELLED"
    | "RATE_LIMIT_BLOCKED"
    | "SECURITY_DENIED"
    | "ACCOUNT_DELETED"
    | "DATA_EXPORTED";
  details: string;
  ipAddress: string;
  userAgent?: string;
  status: "SUCCESS" | "FAILURE" | "WARNING";
}

let schemaInitialized = false;

function getSql() {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl || dbUrl.startsWith("postgresql://user:password")) {
    throw new Error(
      "CRITICAL: DATABASE_URL is not configured. Neon Postgres is the single source of truth."
    );
  }
  return neon(dbUrl);
}

export async function ensureNeonSchema(): Promise<void> {
  if (schemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      phone TEXT,
      date_of_birth TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS test_drive_bookings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      car_name TEXT NOT NULL DEFAULT 'Rolls-Royce Ghost Black Badge',
      car_price INT NOT NULL DEFAULT 462400,
      booking_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT 'Beverly Hills Showroom',
      has_license BOOLEAN NOT NULL DEFAULT TRUE,
      booking_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'CONFIRMED',
      user_id TEXT,
      vehicle_id TEXT,
      driver_license_number TEXT,
      special_requests TEXT,
      admin_notes TEXT,
      approved_by TEXT,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      user_agent TEXT,
      status TEXT NOT NULL DEFAULT 'SUCCESS'
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS vehicles_catalog (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price_usd INT NOT NULL,
      specs TEXT NOT NULL
    );
  `;

  // Seed default Admin and VIP Client accounts only if users table is empty (Bcrypt Cost 12)
  const existingUsers = await sql`SELECT COUNT(*)::int AS cnt FROM users;`;
  if (existingUsers[0]?.cnt === 0) {
    const adminHash = await bcrypt.hash("Admin@123", 12);
    const userHash = await bcrypt.hash("User@123", 12);

    await sql`
      INSERT INTO users (id, name, email, password_hash, role, phone)
      VALUES
        ('usr_admin_001', 'Alexander Vance', 'admin@veylora.com', ${adminHash}, 'admin', '+1 (310) 849-2000'),
        ('usr_client_002', 'Tariq Mansoor', 'user@veylora.com', ${userHash}, 'user', '+1 (310) 555-0144')
      ON CONFLICT (email) DO NOTHING;
    `;
  }

  schemaInitialized = true;
}

// Helper to map a Postgres row from test_drive_bookings into BookingRecord
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRowToBooking(row: Record<string, any>): BookingRecord {
  const normalizedStatus =
    row.status === "CONFIRMED" ? "APPROVED" : (row.status as BookingStatus);
  return {
    id: row.booking_id || String(row.id),
    userId: row.email,
    userEmail: row.email,
    userName: row.full_name,
    userPhone: row.phone,
    vehicleId: "rolls-royce-ghost",
    vehicleName: row.car_name,
    preferredDate: row.booking_date,
    preferredTime: row.time_slot,
    driverLicenseNumber: row.has_license ? "VERIFIED-US-DL" : "PENDING",
    specialRequests: row.location || "",
    status: normalizedStatus,
    adminNotes: undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    approvedBy: undefined,
  };
}

// User Methods (Neon Postgres)
export async function findUserByEmail(email: string): Promise<UserRecord | undefined> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, password_hash, role, phone, date_of_birth, created_at
    FROM users
    WHERE LOWER(email) = LOWER(${email})
    LIMIT 1;
  `;
  if (!rows[0]) return undefined;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role as UserRole,
    phone: r.phone || undefined,
    dateOfBirth: r.date_of_birth || undefined,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function findUserById(id: string): Promise<UserRecord | undefined> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, email, password_hash, role, phone, date_of_birth, created_at
    FROM users
    WHERE id = ${id}
    LIMIT 1;
  `;
  if (!rows[0]) return undefined;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role as UserRole,
    phone: r.phone || undefined,
    dateOfBirth: r.date_of_birth || undefined,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function createUser(
  user: Omit<UserRecord, "id" | "createdAt">
): Promise<UserRecord> {
  await ensureNeonSchema();
  const sql = getSql();
  const id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const rows = await sql`
    INSERT INTO users (id, name, email, password_hash, role, phone, date_of_birth)
    VALUES (${id}, ${user.name}, ${user.email}, ${user.passwordHash}, ${user.role}, ${user.phone || null}, ${user.dateOfBirth || null})
    RETURNING id, name, email, password_hash, role, phone, date_of_birth, created_at;
  `;
  const r = rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role as UserRole,
    phone: r.phone || undefined,
    dateOfBirth: r.date_of_birth || undefined,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function deleteUser(userId: string): Promise<boolean> {
  await ensureNeonSchema();
  const sql = getSql();
  const user = await findUserById(userId);
  if (!user) return false;

  await sql`DELETE FROM test_drive_bookings WHERE LOWER(email) = LOWER(${user.email});`;
  await sql`DELETE FROM users WHERE id = ${userId};`;
  return true;
}

export async function getUserExportData(userId: string) {
  const user = await findUserById(userId);
  if (!user) return null;
  const bookings = await getBookingsByUserId(userId, user.email);

  return {
    exportDate: new Date().toISOString(),
    organization: "VEYLORA Luxury Showroom Sanctuary",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth || "Not provided",
      role: user.role,
      memberSince: user.createdAt,
    },
    bookings: bookings.map((b) => ({
      referenceId: b.id,
      vehicle: b.vehicleName,
      date: b.preferredDate,
      time: b.preferredTime,
      driverLicenseProvided: b.driverLicenseNumber ? `***${b.driverLicenseNumber.slice(-4)}` : "None",
      specialRequests: b.specialRequests || "None",
      status: b.status,
      createdAt: b.createdAt,
    })),
    dataRightsNotice:
      "Under GDPR (EU) and DPDP (India/Global), this export reflects all active records held in VEYLORA Neon Postgres systems.",
  };
}

// Unified Booking Methods (Neon Postgres test_drive_bookings table)
export async function getAllBookings(): Promise<BookingRecord[]> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM test_drive_bookings
    ORDER BY created_at DESC;
  `;
  return rows.map(mapRowToBooking);
}

export async function getBookingsByUserId(
  userId: string,
  userEmail?: string
): Promise<BookingRecord[]> {
  await ensureNeonSchema();
  const sql = getSql();
  const targetEmail = userEmail || userId;
  const rows = await sql`
    SELECT * FROM test_drive_bookings
    WHERE LOWER(email) = LOWER(${targetEmail})
    ORDER BY created_at DESC;
  `;
  return rows.map(mapRowToBooking);
}

export async function getBookingById(id: string): Promise<BookingRecord | undefined> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM test_drive_bookings
    WHERE booking_id = ${id} OR id::text = ${id}
    LIMIT 1;
  `;
  if (!rows[0]) return undefined;
  return mapRowToBooking(rows[0]);
}

export async function createBooking(
  bookingData: Omit<BookingRecord, "id" | "createdAt" | "updatedAt" | "status"> & {
    status?: BookingStatus;
    bookingId?: string;
    location?: string;
  }
): Promise<BookingRecord> {
  await ensureNeonSchema();
  const sql = getSql();
  const bookingId =
    bookingData.bookingId ||
    `VEYLORA-${Math.floor(1000 + Math.random() * 9000)}`;
  const status = bookingData.status || "PENDING";
  const location =
    bookingData.location ||
    bookingData.specialRequests ||
    "Beverly Hills Showroom";

  const rows = await sql`
    INSERT INTO test_drive_bookings (
      full_name, phone, email, car_name, car_price,
      booking_date, time_slot, location, has_license,
      booking_id, status
    ) VALUES (
      ${bookingData.userName},
      ${bookingData.userPhone},
      ${bookingData.userEmail},
      ${bookingData.vehicleName},
      462400,
      ${bookingData.preferredDate},
      ${bookingData.preferredTime},
      ${location},
      true,
      ${bookingId},
      ${status}
    )
    RETURNING *;
  `;
  return mapRowToBooking(rows[0]);
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<BookingRecord | null> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    UPDATE test_drive_bookings
    SET status = ${status}
    WHERE booking_id = ${id} OR id::text = ${id}
    RETURNING *;
  `;
  if (!rows[0]) return null;
  return mapRowToBooking(rows[0]);
}

// Audit Log Methods (Neon Postgres audit_logs table)
export async function recordAuditLog(
  log: Omit<AuditLogRecord, "id" | "timestamp">
): Promise<AuditLogRecord> {
  await ensureNeonSchema();
  const sql = getSql();
  const id = `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const rows = await sql`
    INSERT INTO audit_logs (
      id, actor_email, actor_role, action, details, ip_address, user_agent, status
    ) VALUES (
      ${id}, ${log.actorEmail}, ${log.actorRole}, ${log.action},
      ${log.details}, ${log.ipAddress}, ${log.userAgent || null}, ${log.status}
    )
    RETURNING *;
  `;
  const r = rows[0];
  return {
    id: r.id,
    timestamp: new Date(r.timestamp).toISOString(),
    actorEmail: r.actor_email,
    actorRole: r.actor_role,
    action: r.action as AuditLogRecord["action"],
    details: r.details,
    ipAddress: r.ip_address,
    userAgent: r.user_agent || undefined,
    status: r.status as AuditLogRecord["status"],
  };
}

export async function getAuditLogs(limit: number = 50): Promise<AuditLogRecord[]> {
  await ensureNeonSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT * FROM audit_logs
    ORDER BY timestamp DESC
    LIMIT ${limit};
  `;
  return rows.map((r) => ({
    id: r.id,
    timestamp: new Date(r.timestamp).toISOString(),
    actorEmail: r.actor_email,
    actorRole: r.actor_role,
    action: r.action as AuditLogRecord["action"],
    details: r.details,
    ipAddress: r.ip_address,
    userAgent: r.user_agent || undefined,
    status: r.status as AuditLogRecord["status"],
  }));
}

// ============================================================================
// Dynamic Vehicle Inventory Methods (Neon Postgres vehicles_catalog + Base Fleet)
// Supports Admin Add Vehicle, Edit Price, and Delete Vehicle
// ============================================================================

export async function getCatalogVehicles(type?: "car" | "bike"): Promise<Vehicle[]> {
  await ensureNeonSchema();
  const sql = getSql();

  const dbRows = await sql`
    SELECT id, name, price_usd, specs
    FROM vehicles_catalog
    ORDER BY price_usd DESC;
  `;

  // Ensure all default VEHICLES exist in vehicles_catalog unless explicitly deleted (price_usd = -1)
  const dbMap = new Map<string, { id: string; name: string; price_usd: number; specs: string }>();
  for (const r of dbRows) {
    dbMap.set(String(r.id), {
      id: String(r.id),
      name: String(r.name),
      price_usd: Number(r.price_usd),
      specs: String(r.specs),
    });
  }

  for (const baseV of VEHICLES) {
    if (!dbMap.has(baseV.id)) {
      const summarySpecs = `${baseV.type.toUpperCase()} | ${baseV.specs.engine} · ${baseV.specs.horsepower} | ${baseV.image}`;
      await sql`
        INSERT INTO vehicles_catalog (id, name, price_usd, specs)
        VALUES (${baseV.id}, ${baseV.name}, ${baseV.price}, ${summarySpecs})
        ON CONFLICT (id) DO NOTHING;
      `;
      dbMap.set(baseV.id, {
        id: baseV.id,
        name: baseV.name,
        price_usd: baseV.price,
        specs: summarySpecs,
      });
    }
  }

  const results: Vehicle[] = [];
  const baseById = new Map(VEHICLES.map((v) => [v.id, v]));

  for (const [id, row] of dbMap.entries()) {
    // Soft-deleted flag: price_usd <= 0 means deleted by Admin
    if (row.price_usd <= 0) continue;

    const base = baseById.get(id);
    if (base) {
      results.push({
        ...base,
        name: row.name || base.name,
        price: row.price_usd,
        emiMonthly: Math.round(row.price_usd / 60),
      });
    } else {
      // Custom Admin-added vehicle stored in vehicles_catalog
      const parts = row.specs.split("|").map((p) => p.trim());
      const parsedType: "car" | "bike" =
        parts[0]?.toLowerCase() === "bike" ? "bike" : "car";
      const engineAndHp = parts[1] || row.specs || "Bespoke VEYLORA Commission";
      const customImg =
        parts[2] ||
        (parsedType === "bike" ? "/images/bikes/ducati.jpg" : "/images/cars/rolls-royce.jpg");

      const [enginePart, hpPart] = engineAndHp.split("·").map((s) => s.trim());

      results.push({
        id: row.id,
        type: parsedType,
        name: row.name,
        modelCode: `VEY-${row.id.slice(0, 8).toUpperCase()}`,
        tagline: "Bespoke Beverly Hills Sanctuary Commission",
        price: row.price_usd,
        emiMonthly: Math.round(row.price_usd / 60),
        image: customImg,
        featured: true,
        colors: [
          { name: "Obsidian Black", hex: "#080809" },
          { name: "Sovereign Gold", hex: "#D4AF37" },
          { name: "Arctic Pearl", hex: "#F5F5F7" },
        ],
        specs: {
          engine: enginePart || "Twin-Turbo V8 / V12",
          horsepower: hpPart || "600+ HP",
          torque: "800 Nm",
          acceleration: "3.4 sec (0-100 km/h)",
          topSpeed: "310 km/h",
          transmission: "8-Speed Dual-Clutch Automatic",
          fuelType: "Premium 98 Octane",
          driveTrain: "All-Wheel Drive",
        },
        description: `${row.name} — Custom commissioned vehicle added to the VEYLORA Beverly Hills fleet. Specifications: ${engineAndHp}.`,
        highlightFeatures: [
          "Bespoke Beverly Hills Showroom Specification",
          "Full Carbon & Hand-Stitched Leather Cabin",
          "Concierge White-Glove Delivery Available",
        ],
        receptionistRecommendation:
          "Recommended by VEYLORA Executive Concierge.",
        stock: 2,
      });
    }
  }

  if (type) {
    return results.filter((v) => v.type === type);
  }
  return results;
}

export async function addCatalogVehicle(input: {
  name: string;
  type: "car" | "bike";
  price: number;
  engine: string;
  horsepower: string;
  image?: string;
}): Promise<Vehicle> {
  await ensureNeonSchema();
  const sql = getSql();
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const id = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
  const defaultImg =
    input.image?.trim() ||
    (input.type === "bike" ? "/images/bikes/ducati.jpg" : "/images/cars/rolls-royce.jpg");
  const packedSpecs = `${input.type.toUpperCase()} | ${input.engine} · ${input.horsepower} | ${defaultImg}`;

  await sql`
    INSERT INTO vehicles_catalog (id, name, price_usd, specs)
    VALUES (${id}, ${input.name}, ${input.price}, ${packedSpecs})
    ON CONFLICT (id) DO UPDATE
    SET name = EXCLUDED.name,
        price_usd = EXCLUDED.price_usd,
        specs = EXCLUDED.specs;
  `;

  const all = await getCatalogVehicles();
  return all.find((v) => v.id === id) || all[0];
}

export async function updateCatalogVehiclePrice(
  id: string,
  newPrice: number,
  newName?: string
): Promise<boolean> {
  await ensureNeonSchema();
  const sql = getSql();

  const existing = await sql`SELECT id, name, specs FROM vehicles_catalog WHERE id = ${id} LIMIT 1;`;
  if (existing.length > 0) {
    await sql`
      UPDATE vehicles_catalog
      SET price_usd = ${newPrice},
          name = COALESCE(${newName ?? null}, name)
      WHERE id = ${id};
    `;
    return true;
  }

  const base = VEHICLES.find((v) => v.id === id);
  if (!base) return false;
  const summarySpecs = `${base.type.toUpperCase()} | ${base.specs.engine} · ${base.specs.horsepower} | ${base.image}`;
  await sql`
    INSERT INTO vehicles_catalog (id, name, price_usd, specs)
    VALUES (${id}, ${newName || base.name}, ${newPrice}, ${summarySpecs});
  `;
  return true;
}

export async function deleteCatalogVehicle(id: string): Promise<boolean> {
  await ensureNeonSchema();
  const sql = getSql();
  // Set price_usd = -1 so default vehicles stay deleted across restarts and custom vehicles are hidden
  await sql`
    INSERT INTO vehicles_catalog (id, name, price_usd, specs)
    VALUES (${id}, 'DELETED', -1, 'DELETED')
    ON CONFLICT (id) DO UPDATE
    SET price_usd = -1;
  `;
  return true;
}
