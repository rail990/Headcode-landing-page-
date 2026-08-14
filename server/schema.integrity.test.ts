import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(new URL("../drizzle/0004_secure_control_foundation.sql", import.meta.url), "utf8");

describe("secure control foundation migration", () => {
  it.each(["layouts", "tracks", "blocks", "signals", "points", "routes", "locos"])("adds ownership/cascade integrity for %s", table => {
    expect(migration).toContain(`ALTER TABLE \`${table}\``);
    expect(migration).toMatch(new RegExp(`FOREIGN KEY \\(\\\`(?:userId|layoutId)\\\`\\).*ON DELETE CASCADE`));
  });

  it("uses safe deletion for optional block relationships", () => {
    expect(migration).toContain("tracks_blockId_blocks_id_fk");
    expect(migration).toContain("signals_protectsBlockId_blocks_id_fk");
    expect(migration.match(/ON DELETE SET NULL/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it.each([
    "block_operational_states", "point_operational_states", "signal_operational_states",
    "route_operational_states", "locomotive_operational_states", "hardware_connections",
  ])("creates separate %s persistence", table => {
    expect(migration).toContain(`CREATE TABLE \`${table}\``);
  });

  it("defaults observed safety-critical values to uncertainty", () => {
    expect(migration).toMatch(/`occupancy`[^\n]+DEFAULT 'unknown'/);
    expect(migration).toMatch(/`observedCondition`[^\n]+DEFAULT 'unknown'/);
    expect(migration).toMatch(/`observedAspect`[^\n]+DEFAULT 'unknown'/);
    expect(migration).toMatch(/`state`[^\n]+DEFAULT 'disconnected'/);
  });
});
