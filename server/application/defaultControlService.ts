import { ApplicationControlService } from "./controlService";
import { requireOwnedLayout, requireOwnedResource } from "./authorization";
import { setLocomotiveCommandedState, stopAllLocomotives } from "../db";

export const controlService = new ApplicationControlService({
  async assertLayoutOwned(userId, layoutId) { await requireOwnedLayout(userId, layoutId); },
  async assertLocomotiveOwned(userId, locomotiveId) {
    const locomotive = await requireOwnedResource(userId, "locomotive", locomotiveId);
    return { layoutId: locomotive.layoutId };
  },
  async setLocomotiveCommandedState(locomotiveId, speed, direction) {
    await setLocomotiveCommandedState(locomotiveId, speed, direction);
  },
  async stopAllLocomotives(layoutId) { await stopAllLocomotives(layoutId); },
});
