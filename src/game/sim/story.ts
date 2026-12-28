import type { RoomId } from "./collision";

export interface DialogueLine {
  speaker: string;
  text: string;
}

/** What Elise says when the game starts. */
export const INTRO_LINES: DialogueLine[] = [
  { speaker: "Elise", text: "Ughh, another day.. just great.." },
  { speaker: "Elise", text: "Guess I should see what we have for breakfast" },
];
/** What she says when she checks the fridge. */
export const FRIDGE_LINES: DialogueLine[] = [
  { speaker: "Elise", text: "Hmm.. there's barely anything in here." },
];
/** The quest the opening dialogue hands out. */
export const FRIDGE_QUEST = "Check the fridge";

export interface Story {
  /** The dialogue being spoken: the opening lines first, later the fridge lines. */
  script: DialogueLine[];
  /** Index of the line on screen, or null while nobody is talking. */
  line: number | null;
  quest: { title: string; done: boolean } | null;
  /** Seconds into the "Elise opens the fridge" clip, or null while it is not on screen. */
  fridgeScene: number | null;
}

/** The clip stops here and holds until she has finished talking. */
export const FRIDGE_FREEZE_SECONDS = 3.4;

export function createStory(): Story {
  return { script: INTRO_LINES, line: 0, quest: null, fridgeScene: null };
}

export function currentLine(s: Story): DialogueLine | null {
  return s.line === null ? null : (s.script[s.line] ?? null);
}

/**
 * Show the next line; after the last one the dialogue closes, the opening hands out
 * the quest, and the fridge clip gives way to the playable character.
 */
export function advanceDialogue(s: Story): void {
  if (s.line === null) return;
  if (s.line + 1 < s.script.length) {
    s.line += 1;
    return;
  }
  s.line = null;
  s.fridgeScene = null;
  if (s.script === INTRO_LINES) s.quest = { title: FRIDGE_QUEST, done: false };
}

/** The floor in front of the fridge, in the living room's kitchen. */
export const FRIDGE = {
  room: "living" as RoomId,
  zone: { minX: 1.45, maxX: 2.45, minZ: -4.05, maxZ: -3.3 },
  /** Where the prompt floats: on the fridge door. */
  icon: { x: 1.96, y: 1.25, z: -4.1 },
};

/** True when she stands at the fridge while the quest still asks for it. */
export function canCheckFridge(s: Story, room: RoomId, x: number, z: number): boolean {
  if (!s.quest || s.quest.done || room !== FRIDGE.room) return false;
  const { minX, maxX, minZ, maxZ } = FRIDGE.zone;
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

/** One press of E finishes the quest and starts the clip of her opening the fridge. */
export function checkFridge(s: Story, room: RoomId, x: number, z: number): boolean {
  if (!canCheckFridge(s, room, x, z) || !s.quest) return false;
  s.quest.done = true;
  s.fridgeScene = 0;
  return true;
}

/** Play the clip up to its freeze. Returns true once, on the step it freezes and she starts to talk. */
export function stepFridgeScene(s: Story, dt: number): boolean {
  if (s.fridgeScene === null || s.fridgeScene >= FRIDGE_FREEZE_SECONDS) return false;
  s.fridgeScene = Math.min(s.fridgeScene + dt, FRIDGE_FREEZE_SECONDS);
  if (s.fridgeScene < FRIDGE_FREEZE_SECONDS) return false;
  s.script = FRIDGE_LINES;
  s.line = 0;
  return true;
}
