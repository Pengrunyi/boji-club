import type { MapId } from "../config/balance";

export const MAP_ORDER: MapId[] = ["ring", "forest", "gate"];

export interface CampaignState {
  cleared: MapId[];
}

const KEY = "boji-club-campaign";

export function emptyCampaign(): CampaignState {
  return { cleared: [] };
}

export function isCleared(state: CampaignState, id: MapId): boolean {
  return state.cleared.includes(id);
}

export function isUnlocked(state: CampaignState, id: MapId): boolean {
  const index = MAP_ORDER.indexOf(id);
  if (index <= 0) return true;
  return isCleared(state, MAP_ORDER[index - 1]);
}

export function nextMap(id: MapId): MapId | null {
  const index = MAP_ORDER.indexOf(id);
  if (index < 0 || index >= MAP_ORDER.length - 1) return null;
  return MAP_ORDER[index + 1];
}

export function markCleared(state: CampaignState, id: MapId): CampaignState {
  if (state.cleared.includes(id)) return state;
  return { cleared: [...state.cleared, id] };
}

export function campaignDone(state: CampaignState): boolean {
  return MAP_ORDER.every((id) => state.cleared.includes(id));
}

function isMapId(value: unknown): value is MapId {
  return value === "ring" || value === "forest" || value === "gate";
}

export function parseCampaign(raw: string | null): CampaignState {
  if (!raw) return emptyCampaign();
  try {
    const data = JSON.parse(raw) as { cleared?: unknown };
    if (!Array.isArray(data.cleared)) return emptyCampaign();
    const cleared: MapId[] = [];
    for (const entry of data.cleared) {
      if (isMapId(entry) && !cleared.includes(entry)) cleared.push(entry);
    }
    return { cleared };
  } catch {
    return emptyCampaign();
  }
}

export function loadCampaign(): CampaignState {
  try {
    return parseCampaign(localStorage.getItem(KEY));
  } catch {
    return emptyCampaign();
  }
}

export function saveCampaign(state: CampaignState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode or disabled storage */
  }
}

export function recordClear(id: MapId): CampaignState {
  const next = markCleared(loadCampaign(), id);
  saveCampaign(next);
  return next;
}
