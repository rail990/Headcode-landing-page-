import { TRPCError } from "@trpc/server";
import {
  getBlockById, getLayoutById, getLocoById, getPointById,
  getRouteById, getSignalById, getTrackById,
} from "../db";
import type { Block, Loco, Point, Route, Signal, Track } from "../../drizzle/schema";

export type LayoutResourceKind = "track" | "block" | "signal" | "point" | "route" | "locomotive";
type LayoutResource = { id: number; layoutId: number };

const notFound = (label: string): never => {
  throw new TRPCError({ code: "NOT_FOUND", message: `${label} not found` });
};

export async function requireOwnedLayout(userId: number, layoutId: number) {
  const layout = await getLayoutById(layoutId, userId);
  if (!layout) return notFound("Layout");
  return layout;
}

async function loadResource(kind: LayoutResourceKind, id: number): Promise<LayoutResource | null> {
  switch (kind) {
    case "track": return getTrackById(id);
    case "block": return getBlockById(id);
    case "signal": return getSignalById(id);
    case "point": return getPointById(id);
    case "route": return getRouteById(id);
    case "locomotive": return getLocoById(id);
  }
}

export function requireOwnedResource(userId: number, kind: "track", id: number): Promise<Track>;
export function requireOwnedResource(userId: number, kind: "block", id: number): Promise<Block>;
export function requireOwnedResource(userId: number, kind: "signal", id: number): Promise<Signal>;
export function requireOwnedResource(userId: number, kind: "point", id: number): Promise<Point>;
export function requireOwnedResource(userId: number, kind: "route", id: number): Promise<Route>;
export function requireOwnedResource(userId: number, kind: "locomotive", id: number): Promise<Loco>;
export async function requireOwnedResource(userId: number, kind: LayoutResourceKind, id: number): Promise<LayoutResource> {
  const resource = await loadResource(kind, id);
  if (!resource) return notFound(kind[0].toUpperCase() + kind.slice(1));
  await requireOwnedLayout(userId, resource.layoutId);
  return resource;
}

export async function requireResourcesInLayout(
  userId: number,
  layoutId: number,
  references: Partial<Record<LayoutResourceKind, readonly number[]>>,
) {
  await requireOwnedLayout(userId, layoutId);
  for (const [kind, ids] of Object.entries(references) as Array<[LayoutResourceKind, readonly number[]]>) {
    for (const id of Array.from(new Set(ids))) {
      const resource = await loadResource(kind, id);
      if (!resource) return notFound(kind[0].toUpperCase() + kind.slice(1));
      await requireOwnedLayout(userId, resource.layoutId);
      if (resource.layoutId !== layoutId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `${kind} ${id} belongs to another layout` });
      }
    }
  }
}
