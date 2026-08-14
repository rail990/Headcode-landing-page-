import { eq, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  betaSignups, InsertBetaSignup,
  layouts, InsertLayout,
  tracks, InsertTrack,
  blocks, InsertBlock,
  signals, InsertSignal,
  points, InsertPoint,
  routes, InsertRoute,
  locos, InsertLoco, locomotiveOperationalStates,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Beta Signups ─────────────────────────────────────────────────────────────

export async function createBetaSignup(data: InsertBetaSignup) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(betaSignups).values(data);
}

export async function getBetaSignupByEmail(email: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(betaSignups).where(eq(betaSignups.email, email)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllBetaSignups() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(betaSignups);
}

// ─── Layouts ──────────────────────────────────────────────────────────────────

export async function createLayout(data: InsertLayout) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(layouts).values(data);
  return result;
}

export async function getLayoutsByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(layouts).where(eq(layouts.userId, userId));
}

export async function getLayoutById(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(layouts).where(and(eq(layouts.id, id), eq(layouts.userId, userId))).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateLayout(id: number, userId: number, data: Partial<InsertLayout>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(layouts).set(data).where(and(eq(layouts.id, id), eq(layouts.userId, userId)));
}

export async function deleteLayout(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(layouts).where(and(eq(layouts.id, id), eq(layouts.userId, userId)));
}

// ─── Tracks ───────────────────────────────────────────────────────────────────

export async function createTrack(data: InsertTrack) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(tracks).values(data);
}

export async function getTracksByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(tracks).where(eq(tracks.layoutId, layoutId));
}

export async function getTrackById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(tracks).where(eq(tracks.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updateTrack(id: number, data: Partial<InsertTrack>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(tracks).set(data).where(eq(tracks.id, id));
}

export async function deleteTrack(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(tracks).where(eq(tracks.id, id));
}

export async function deleteTracksByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(tracks).where(eq(tracks.layoutId, layoutId));
}

// ─── Blocks ───────────────────────────────────────────────────────────────────

export async function createBlock(data: InsertBlock) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(blocks).values(data);
}

export async function getBlocksByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(blocks).where(eq(blocks.layoutId, layoutId));
}

export async function getBlockById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(blocks).where(eq(blocks.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateBlock(id: number, data: Partial<InsertBlock>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(blocks).set(data).where(eq(blocks.id, id));
}

export async function deleteBlock(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(blocks).where(eq(blocks.id, id));
}

// ─── Signals ──────────────────────────────────────────────────────────────────

export async function createSignal(data: InsertSignal) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(signals).values(data);
}

export async function getSignalsByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(signals).where(eq(signals.layoutId, layoutId));
}

export async function getSignalById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(signals).where(eq(signals.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updateSignal(id: number, data: Partial<InsertSignal>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(signals).set(data).where(eq(signals.id, id));
}

export async function deleteSignal(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(signals).where(eq(signals.id, id));
}

// ─── Points ───────────────────────────────────────────────────────────────────

export async function createPoint(data: InsertPoint) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(points).values(data);
}

export async function getPointsByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(points).where(eq(points.layoutId, layoutId));
}

export async function getPointById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(points).where(eq(points.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updatePoint(id: number, data: Partial<InsertPoint>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(points).set(data).where(eq(points.id, id));
}

export async function deletePoint(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(points).where(eq(points.id, id));
}

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function createRoute(data: InsertRoute) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(routes).values(data);
}

export async function getRouteById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(routes).where(eq(routes.id, id));
  return rows[0] || null;
}

export async function getRoutesByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(routes).where(eq(routes.layoutId, layoutId));
}

export async function updateRoute(id: number, data: Partial<InsertRoute>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(routes).set(data).where(eq(routes.id, id));
}

export async function deleteRoute(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(routes).where(eq(routes.id, id));
}

// ─── Locos ────────────────────────────────────────────────────────────────────

export async function createLoco(data: InsertLoco) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(locos).values(data);
}

export async function getLocosByLayoutId(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.select().from(locos).where(eq(locos.layoutId, layoutId));
}

export async function getLocoById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.select().from(locos).where(eq(locos.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updateLoco(id: number, data: Partial<InsertLoco>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(locos).set(data).where(eq(locos.id, id));
}

export async function setLocomotiveCommandedState(id: number, speed: number, direction?: "forward" | "reverse") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const current = await getLocoById(id);
  if (!current) throw new Error("Locomotive not found");
  const commandedDirection = direction ?? current.direction ?? "forward";
  await db.transaction(async tx => {
    await tx.update(locos).set({ currentSpeed: speed, direction: commandedDirection }).where(eq(locos.id, id));
    await tx.insert(locomotiveOperationalStates).values({
      locomotiveId: id, commandedSpeed: speed, commandedDirection, quality: "unknown",
    }).onDuplicateKeyUpdate({ set: { commandedSpeed: speed, commandedDirection, quality: "unknown", observedSpeed: null, observedAt: null } });
  });
}

export async function stopAllLocomotives(layoutId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const layoutLocos = await getLocosByLayoutId(layoutId);
  await db.transaction(async tx => {
    await tx.update(locos).set({ currentSpeed: 0 }).where(eq(locos.layoutId, layoutId));
    for (const loco of layoutLocos) {
      await tx.insert(locomotiveOperationalStates).values({
        locomotiveId: loco.id, commandedSpeed: 0, commandedDirection: loco.direction ?? "forward", quality: "unknown",
      }).onDuplicateKeyUpdate({ set: { commandedSpeed: 0, quality: "unknown", observedSpeed: null, observedAt: null } });
    }
  });
}

export async function deleteLoco(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(locos).where(eq(locos.id, id));
}
