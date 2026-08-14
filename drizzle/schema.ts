import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, float, index, uniqueIndex } from "drizzle-orm/mysql-core";
import type { PointPosition } from "../shared/control/hardware";
import type { SignalAspect } from "../shared/control/state";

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
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  mode: mysqlEnum("mode", ["dc", "dcc", "hybrid"]).notNull(),
  gauge: varchar("gauge", { length: 20 }).default("N"),
  // Canvas state (viewport position, zoom level)
  canvasState: json("canvasState"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("layouts_user_idx").on(table.userId)]);

export type Layout = typeof layouts.$inferSelect;
export type InsertLayout = typeof layouts.$inferInsert;

// ─── Track Segments ───────────────────────────────────────────────────────────

export const tracks = mysqlTable("tracks", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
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
}, (table) => [index("tracks_layout_idx").on(table.layoutId), index("tracks_block_idx").on(table.blockId)]);

export type Track = typeof tracks.$inferSelect;
export type InsertTrack = typeof tracks.$inferInsert;

// ─── Blocks (Track Sections for Detection & Protection) ───────────────────────

export const blocks = mysqlTable("blocks", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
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
}, (table) => [index("blocks_layout_idx").on(table.layoutId)]);

export type Block = typeof blocks.$inferSelect;
export type InsertBlock = typeof blocks.$inferInsert;

// ─── Signals ──────────────────────────────────────────────────────────────────

export const signals = mysqlTable("signals", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  type: mysqlEnum("type", ["2_aspect", "3_aspect", "4_aspect", "shunt"]).notNull(),
  // Which block this signal protects (train must stop before entering if red)
  protectsBlockId: int("protectsBlockId").references(() => blocks.id, { onDelete: "set null" }),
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
}, (table) => [index("signals_layout_idx").on(table.layoutId), index("signals_block_idx").on(table.protectsBlockId)]);

export type Signal = typeof signals.$inferSelect;
export type InsertSignal = typeof signals.$inferInsert;

// ─── Points / Turnouts ────────────────────────────────────────────────────────

export const points = mysqlTable("points", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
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
}, (table) => [index("points_layout_idx").on(table.layoutId)]);

export type Point = typeof points.$inferSelect;
export type InsertPoint = typeof points.$inferInsert;

// ─── Routes ───────────────────────────────────────────────────────────────────

export const routes = mysqlTable("routes", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  // Route state
  state: mysqlEnum("state", ["unset", "setting", "set", "locked"]).default("unset"),
  // Sequence of point positions and signal aspects required for this route
  // Format: [{ pointId, position }, ...]
  pointSequence: json("pointSequence").$type<Array<{ pointId: number; position: PointPosition }>>(),
  // Signals that must be cleared for this route
  // Format: [{ signalId, aspect }, ...]
  signalSequence: json("signalSequence").$type<Array<{ signalId: number; aspect: SignalAspect }>>(),
  // Blocks reserved by this route
  // Format: [blockId, ...]
  reservedBlocks: json("reservedBlocks").$type<number[]>(),
  // Color for visual identification on control panel
  color: varchar("color", { length: 7 }).default("#3b82f6"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("routes_layout_idx").on(table.layoutId)]);

export type Route = typeof routes.$inferSelect;
export type InsertRoute = typeof routes.$inferInsert;

// ─── Locos (Locomotive Roster) ────────────────────────────────────────────────

export const locos = mysqlTable("locos", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  // DCC address (null for DC-only locos)
  dccAddress: int("dccAddress"),
  // For DC: which block/power district this loco is assigned to
  dcBlockId: int("dcBlockId").references(() => blocks.id, { onDelete: "set null" }),
  // Control mode
  mode: mysqlEnum("mode", ["dcc", "dc"]).notNull(),
  // Speed profile
  maxSpeed: int("maxSpeed").default(128),
  // Current state (runtime)
  currentSpeed: int("currentSpeed").default(0),
  direction: mysqlEnum("direction", ["forward", "reverse"]).default("forward"),
  // Current block (where the loco is detected)
  currentBlockId: int("currentBlockId").references(() => blocks.id, { onDelete: "set null" }),
  // Loco metadata
  manufacturer: varchar("manufacturer", { length: 100 }),
  model: varchar("model", { length: 100 }),
  imageUrl: text("imageUrl"),
  // Function mapping (F0-F28)
  // Format: { "0": "Headlight", "1": "Sound", "2": "Horn", ... }
  functions: json("functions").$type<Record<string, string>>(),
  // Notes
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("locos_layout_idx").on(table.layoutId), index("locos_dcc_address_idx").on(table.layoutId, table.dccAddress)]);

export type Loco = typeof locos.$inferSelect;
export type InsertLoco = typeof locos.$inferInsert;

// Operational observations are deliberately separate from configuration and
// commanded values. New rows default to unknown and therefore restrictive.
export const blockOperationalStates = mysqlTable("block_operational_states", {
  blockId: int("blockId").primaryKey().references(() => blocks.id, { onDelete: "cascade" }),
  occupancy: mysqlEnum("occupancy", ["clear", "occupied", "unknown", "stale", "fault"]).default("unknown").notNull(),
  quality: mysqlEnum("quality", ["unknown", "current", "stale", "fault", "disconnected"]).default("unknown").notNull(),
  observedAt: timestamp("observedAt"),
  detail: text("detail"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const pointOperationalStates = mysqlTable("point_operational_states", {
  pointId: int("pointId").primaryKey().references(() => points.id, { onDelete: "cascade" }),
  commandedPosition: mysqlEnum("commandedPosition", ["normal", "reverse"]),
  observedCondition: mysqlEnum("observedCondition", ["normal", "reverse", "moving", "unknown", "unproved", "fault"]).default("unknown").notNull(),
  quality: mysqlEnum("quality", ["unknown", "current", "stale", "fault", "disconnected"]).default("unknown").notNull(),
  observedAt: timestamp("observedAt"),
  detail: text("detail"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const signalOperationalStates = mysqlTable("signal_operational_states", {
  signalId: int("signalId").primaryKey().references(() => signals.id, { onDelete: "cascade" }),
  requestedAspect: mysqlEnum("requestedAspect", ["red", "yellow", "double_yellow", "green"]).default("red").notNull(),
  observedAspect: mysqlEnum("observedAspect", ["red", "yellow", "double_yellow", "green", "unknown", "fault"]).default("unknown").notNull(),
  quality: mysqlEnum("quality", ["unknown", "current", "stale", "fault", "disconnected"]).default("unknown").notNull(),
  observedAt: timestamp("observedAt"),
  detail: text("detail"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const routeOperationalStates = mysqlTable("route_operational_states", {
  routeId: int("routeId").primaryKey().references(() => routes.id, { onDelete: "cascade" }),
  condition: mysqlEnum("condition", ["unset", "setting", "set", "locked", "occupied", "releasing", "fault"]).default("unset").notNull(),
  quality: mysqlEnum("quality", ["unknown", "current", "stale", "fault", "disconnected"]).default("unknown").notNull(),
  detail: text("detail"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const locomotiveOperationalStates = mysqlTable("locomotive_operational_states", {
  locomotiveId: int("locomotiveId").primaryKey().references(() => locos.id, { onDelete: "cascade" }),
  commandedSpeed: int("commandedSpeed").default(0).notNull(),
  commandedDirection: mysqlEnum("commandedDirection", ["forward", "reverse"]).default("forward").notNull(),
  observedSpeed: int("observedSpeed"),
  quality: mysqlEnum("quality", ["unknown", "current", "stale", "fault", "disconnected"]).default("unknown").notNull(),
  observedAt: timestamp("observedAt"),
  detail: text("detail"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const hardwareConnections = mysqlTable("hardware_connections", {
  id: int("id").autoincrement().primaryKey(),
  layoutId: int("layoutId").notNull().references(() => layouts.id, { onDelete: "cascade" }),
  driverType: varchar("driverType", { length: 64 }).notNull(),
  state: mysqlEnum("state", ["connected", "degraded", "disconnected", "fault"]).default("disconnected").notNull(),
  lastSeenAt: timestamp("lastSeenAt"),
  detail: text("detail"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("hardware_connections_layout_idx").on(table.layoutId), uniqueIndex("hardware_connections_layout_driver_uidx").on(table.layoutId, table.driverType)]);
