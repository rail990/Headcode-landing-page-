import { relations } from "drizzle-orm";
import {
  users, layouts, tracks, blocks, signals, points, routes, locos,
  blockOperationalStates, pointOperationalStates, signalOperationalStates,
  routeOperationalStates, locomotiveOperationalStates, hardwareConnections,
} from "./schema";

export const usersRelations = relations(users, ({ many }) => ({ layouts: many(layouts) }));
export const layoutsRelations = relations(layouts, ({ one, many }) => ({
  user: one(users, { fields: [layouts.userId], references: [users.id] }),
  tracks: many(tracks), blocks: many(blocks), signals: many(signals), points: many(points),
  routes: many(routes), locos: many(locos), hardwareConnections: many(hardwareConnections),
}));
export const tracksRelations = relations(tracks, ({ one }) => ({
  layout: one(layouts, { fields: [tracks.layoutId], references: [layouts.id] }),
  block: one(blocks, { fields: [tracks.blockId], references: [blocks.id] }),
}));
export const blocksRelations = relations(blocks, ({ one, many }) => ({
  layout: one(layouts, { fields: [blocks.layoutId], references: [layouts.id] }),
  operationalState: one(blockOperationalStates), protectedBySignals: many(signals), tracks: many(tracks),
}));
export const signalsRelations = relations(signals, ({ one }) => ({
  layout: one(layouts, { fields: [signals.layoutId], references: [layouts.id] }),
  protectsBlock: one(blocks, { fields: [signals.protectsBlockId], references: [blocks.id] }),
  operationalState: one(signalOperationalStates),
}));
export const pointsRelations = relations(points, ({ one }) => ({ layout: one(layouts, { fields: [points.layoutId], references: [layouts.id] }), operationalState: one(pointOperationalStates) }));
export const routesRelations = relations(routes, ({ one }) => ({ layout: one(layouts, { fields: [routes.layoutId], references: [layouts.id] }), operationalState: one(routeOperationalStates) }));
export const locosRelations = relations(locos, ({ one }) => ({
  layout: one(layouts, { fields: [locos.layoutId], references: [layouts.id] }),
  dcBlock: one(blocks, { fields: [locos.dcBlockId], references: [blocks.id], relationName: "dcBlock" }),
  currentBlock: one(blocks, { fields: [locos.currentBlockId], references: [blocks.id], relationName: "currentBlock" }),
  operationalState: one(locomotiveOperationalStates),
}));
export const hardwareConnectionsRelations = relations(hardwareConnections, ({ one }) => ({ layout: one(layouts, { fields: [hardwareConnections.layoutId], references: [layouts.id] }) }));
