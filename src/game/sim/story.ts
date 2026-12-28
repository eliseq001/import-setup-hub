import type { OutfitId } from "./closet";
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
  { speaker: "Elise", text: "Hmm, there's barely anything in here" },
  { speaker: "Elise", text: "Guess I should visit the grocery store" },
];
/** The quest the opening dialogue hands out. */
export const FRIDGE_QUEST = "Check the fridge";
/** The quests she gets once she has talked at the fridge. */
export const CLOTHES_QUEST = "Change your clothes";
export const STORE_QUEST = "Get to the store";

export type QuestId = "fridge" | "clothes" | "store";
export interface Quest {
  id: QuestId;
  title: string;
  done: boolean;
}

export interface Story {
  /** The dialogue being spoken: the opening lines first, later the fridge lines. */
  script: DialogueLine[];
  /** Index of the line on screen, or null while nobody is talking. */
  line: number | null;
  /** The quests on screen, in the order they are listed. */
  quests: Quest[];
  /** Seconds into the "Elise opens the fridge" clip, or null while it is not on screen. */
  fridgeScene: number | null;
}

/** The clip stops here and holds until she has finished talking. */
export const FRIDGE_FREEZE_SECONDS = 3.4;

export function createStory(): Story {
  return { script: INTRO_LINES, line: 0, quests: [], fridgeScene: null };
}

export function currentLine(s: Story): DialogueLine | null {
  return s.line === null ? null : (s.script[s.line] ?? null);
}

/**
 * Show the next line; after the last one the dialogue closes and the fridge clip gives
 * way to the playable character. The opening hands out "Check the fridge"; her lines at
 * the fridge replace it with "Change your clothes" and "Get to the store".
 */
export function advanceDialogue(s: Story): void {
  if (s.line === null) return;
  if (s.line + 1 < s.script.length) {
    s.line += 1;
    return;
  }
  s.line = null;
  s.fridgeScene = null;
  if (s.script === INTRO_LINES) {
    s.quests = [{ id: "fridge", title: FRIDGE_QUEST, done: false }];
  } else if (s.script === FRIDGE_LINES) {
    s.quests = [
      { id: "clothes", title: CLOTHES_QUEST, done: false },
      { id: "store", title: STORE_QUEST, done: false },
    ];
  }
}

export function findQuest(s: Story, id: QuestId): Quest | null {
  return s.quests.find((q) => q.id === id) ?? null;
}

/**
 * She picked an outfit at the closet. Anything other than the pajamas she woke up in
 * finishes "Change your clothes". Returns true on the pick that finishes it.
 */
export function changeClothes(s: Story, outfit: OutfitId): boolean {
  const quest = findQuest(s, "clothes");
  if (!quest || quest.done || outfit === "pajamas") return false;
  quest.done = true;
  return true;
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
  const quest = findQuest(s, "fridge");
  if (!quest || quest.done || room !== FRIDGE.room) return false;
  const { minX, maxX, minZ, maxZ } = FRIDGE.zone;
  return x >= minX && x <= maxX && z >= minZ && z <= maxZ;
}

/** One press of E finishes the quest and starts the clip of her opening the fridge. */
export function checkFridge(s: Story, room: RoomId, x: number, z: number): boolean {
  const quest = findQuest(s, "fridge");
  if (!canCheckFridge(s, room, x, z) || !quest) return false;
  quest.done = true;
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
