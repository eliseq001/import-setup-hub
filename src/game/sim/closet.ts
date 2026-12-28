import type { RoomId } from "./collision";

/** The outfits hanging in the closet. Picking one is remembered; the swimsuit has its own model, the others wait for theirs. */
export const OUTFITS = [
  { id: "pajamas", name: "Lilac pajamas" },
  { id: "swimsuit", name: "Striped swimsuit" },
  { id: "casual", name: "White tee & jeans" },
] as const;
export type OutfitId = (typeof OUTFITS)[number]["id"];

/** The floor in front of the bedroom closet. */
export const CLOSET = {
  room: "bedroom" as RoomId,
  zone: { minX: 1.37, maxX: 2.09, minZ: -1.08, maxZ: -0.95 },
  /** Where the prompt floats: on the closet doors. */
  icon: { x: 1.66, y: 1.25, z: -1.3 },
};

/** Length of each clip: "Open both closet doors" and "Close both closet doors". */
export const CLOSET_CLIP_SECONDS = 4.25;

export interface Closet {
  /** closed: normal play. opening/closing: a clip is playing. open: the outfit choices are on screen. */
  phase: "closed" | "opening" | "open" | "closing";
  /** Seconds into the clip that is playing. */
  t: number;
  /** The outfit she picked last. */
  outfit: OutfitId;
}

export function createCloset(): Closet {
  return { phase: "closed", t: 0, outfit: "pajamas" };
}

/** True when she stands at the closed closet. */
export function canOpenCloset(c: Closet, room: RoomId, x: number, z: number): boolean {
  if (c.phase !== "closed" || room !== CLOSET.room) return false;
  const { minX, maxX, minZ, maxZ } = CLOSET.zone;
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

/** One press of E starts the clip of her opening the closet. */
export function openCloset(c: Closet, room: RoomId, x: number, z: number): boolean {
  if (!canOpenCloset(c, room, x, z)) return false;
  c.phase = "opening";
  c.t = 0;
  return true;
}

/** Play the clip. Returns true once, on the step the doors are fully open and the outfits appear. */
export function stepCloset(c: Closet, dt: number): boolean {
  if (c.phase !== "opening" && c.phase !== "closing") return false;
  c.t = Math.min(c.t + dt, CLOSET_CLIP_SECONDS);
  if (c.t < CLOSET_CLIP_SECONDS) return false;
  if (c.phase === "opening") {
    c.phase = "open";
    return true;
  }
  c.phase = "closed";
  c.t = 0;
  return false;
}

/** Pick an outfit; only possible while the closet stands open. */
export function chooseOutfit(c: Closet, outfit: OutfitId): boolean {
  if (c.phase !== "open") return false;
  c.outfit = outfit;
  return true;
}

/** Done choosing: she closes the doors again. */
export function closeCloset(c: Closet): boolean {
  if (c.phase !== "open") return false;
  c.phase = "closing";
  c.t = 0;
  return true;
}
