import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, float } from "drizzle-orm/mysql-core";

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  subscriptionTier: mysqlEnum("subscriptionTier", ["free", "starter", "hobbyist", "enthusiast", "hybrid", "club"]).default("free").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Beta Signups ─────────────────────────────────────────────────────────────

export const betaSignups = mysqlTable("beta_signups", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  layoutType: mysqlEnum("layoutType", ["dc", "dcc", "hybrid"]).notNull(),
  hardware: text("hardware"),
  experienceLevel: mysqlEnum("experienceLevel", ["beginner", "intermediate", "advanced"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BetaSignup = typeof betaSignups.$inferSelect;
export type InsertBetaSignup = typeof betaSignups.$inferInsert;

// ─── Layouts ──────────────────────────────────────────────────────────────────

export const layouts = mysqlTable("layouts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  mode: mysqlEnum("mode", ["dc", "dcc", "hybrid"]).notNull(),
  gauge: varchar("gauge", { length: 20 }).default("N"),
  // Canvas state (viewport position, zoom level)
  canvasState: json("canvasState"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Layout = typeof layouts.$inferSelect;
export type InsertLayout = typeof layouts.$inferInsert;

// ─── Track Segments ───────────────────────────────────────────────────────────

export const tracks = mysqlTable("tracks", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull(),
  type: mysqlEnum("type", ["straight", "curve", "point_left", "point_right", "crossover", "buffer"]).notNull(),
  // Position on canvas (x, y in grid units)
  x: float("x").notNull(),
  y: float("y").notNull(),
  rotation: float("rotation").default(0),
  // Which block this track segment belongs to (nullable for unassigned)
  blockId: int("blockId"),
  // Connection metadata (which tracks connect to this one)
  connections: json("connections"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Track = typeof tracks.$inferSelect;
export type InsertTrack = typeof tracks.$inferInsert;

// ─── Blocks (Track Sections for Detection & Protection) ───────────────────────

export const blocks = mysqlTable("blocks", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  // Detection method for this block
  detectionMethod: mysqlEnum("detectionMethod", ["current_sensing", "ir_sensor", "reed_switch", "manual", "none"]).default("none"),
  // Block state (managed at runtime, stored for persistence)
  state: mysqlEnum("state", ["clear", "occupied", "reserved", "fault"]).default("clear"),
  // Speed limit for this block (0 = no limit, in speed steps)
  speedLimit: int("speedLimit").default(0),
  // Braking distance before this block (in track segments)
  brakingDistance: int("brakingDistance").default(2),
  // Whether this block allows shunting override
  allowShuntOverride: boolean("allowShuntOverride").default(false),
  // Visual position on canvas for the block label
  labelX: float("labelX"),
  labelY: float("labelY"),
  // Color for visual identification
  color: varchar("color", { length: 7 }).default("#10b981"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Block = typeof blocks.$inferSelect;
export type InsertBlock = typeof blocks.$inferInsert;

// ─── Signals ──────────────────────────────────────────────────────────────────

export const signals = mysqlTable("signals", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  type: mysqlEnum("type", ["2_aspect", "3_aspect", "4_aspect", "shunt"]).notNull(),
  // Which block this signal protects (train must stop before entering if red)
  protectsBlockId: int("protectsBlockId"),
  // Current aspect (managed at runtime)
  aspect: mysqlEnum("aspect", ["red", "yellow", "double_yellow", "green"]).default("red"),
  // Position on canvas
  x: float("x").notNull(),
  y: float("y").notNull(),
  rotation: float("rotation").default(0),
  // Auto-clear: automatically set to green when protected block is clear
  autoClear: boolean("autoClear").default(true),
  // DCC address for signal decoder (if using DCC signals)
  dccAddress: int("dccAddress"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Signal = typeof signals.$inferSelect;
export type InsertSignal = typeof signals.$inferInsert;

// ─── Points / Turnouts ────────────────────────────────────────────────────────

export const points = mysqlTable("points", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  // Current position
  position: mysqlEnum("position", ["normal", "reverse"]).default("normal"),
  // Position on canvas
  x: float("x").notNull(),
  y: float("y").notNull(),
  rotation: float("rotation").default(0),
  // DCC address for point motor
  dccAddress: int("dccAddress"),
  // For DC: which GPIO pin controls this point
  gpioPin: int("gpioPin"),
  // Whether this point is locked (part of a set route)
  locked: boolean("locked").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Point = typeof points.$inferSelect;
export type InsertPoint = typeof points.$inferInsert;

// ─── Routes ───────────────────────────────────────────────────────────────────

export const routes = mysqlTable("routes", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  // Route state
  state: mysqlEnum("state", ["unset", "setting", "set", "locked"]).default("unset"),
  // Sequence of point positions and signal aspects required for this route
  // Format: [{ pointId, position }, ...]
  pointSequence: json("pointSequence"),
  // Signals that must be cleared for this route
  // Format: [{ signalId, aspect }, ...]
  signalSequence: json("signalSequence"),
  // Blocks reserved by this route
  // Format: [blockId, ...]
  reservedBlocks: json("reservedBlocks"),
  // Color for visual identification on control panel
  color: varchar("color", { length: 7 }).default("#3b82f6"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Route = typeof routes.$inferSelect;
export type InsertRoute = typeof routes.$inferInsert;

// ─── Locos (Locomotive Roster) ────────────────────────────────────────────────

export const locos = mysqlTable("locos", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  // DCC address (null for DC-only locos)
  dccAddress: int("dccAddress"),
  // For DC: which block/power district this loco is assigned to
  dcBlockId: int("dcBlockId"),
  // Control mode
  mode: mysqlEnum("mode", ["dcc", "dc"]).notNull(),
  // Speed profile
  maxSpeed: int("maxSpeed").default(128),
  // Current state (runtime)
  currentSpeed: int("currentSpeed").default(0),
  direction: mysqlEnum("direction", ["forward", "reverse"]).default("forward"),
  // Current block (where the loco is detected)
  currentBlockId: int("currentBlockId"),
  // Loco metadata
  manufacturer: varchar("manufacturer", { length: 100 }),
  model: varchar("model", { length: 100 }),
  imageUrl: text("imageUrl"),
  // Function mapping (F0-F28)
  // Format: { "0": "Headlight", "1": "Sound", "2": "Horn", ... }
  functions: json("functions"),
  // Notes
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Loco = typeof locos.$inferSelect;
export type InsertLoco = typeof locos.$inferInsert;
