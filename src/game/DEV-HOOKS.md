# Dev hooks (dev builds only)

- `[data-scene-ready]` on the game wrapper: set once the room and character have drawn.
- `window.__game`: `{ state, model, mixer, jiggle }` — `state` is the live game state (player, keys, camYaw, camPitch), `model` the character's cloned scene, `mixer` her AnimationMixer.
- `state.camDist`: camera distance, changed by the mouse wheel.
- `jiggle`: the soft-body bones; `jiggle[i].spring.ox/oy/oz` is the current offset from rest in metres.
- `state.nearDoor`: true while she stands in the door zone; `[data-testid=door-prompt]` is the E icon (`data-near`), `[data-testid=door-fade]` the dark screen (`data-on`).
- `state.player.room`: `"bedroom"`, `"living"` or `"washroom"`; `[data-testid=door-fade]` also carries it as `data-room`. Holding E in a door zone for 0.7 s fills `[data-testid=door-fill]` (`state.doorHold.held` in seconds), then the screen darkens, the room swaps after 140 ms and it clears by 220 ms. Every room is drawn once before `data-scene-ready`.
- `state.story`: `{ line, quest }` — `line` is the index of the opening line on screen (null when over); `[data-testid=dialogue]` is the box (click, E, Space or Enter moves on), `[data-testid=quest]` the quest card (`data-done`). `state.nearFridge`: true at the fridge while the quest is open; one E press there finishes it and sets `state.story.fridgeScene` (seconds into the clip "Elise opens the fridge", null when it is not showing). It runs to 3.4, holds there while she talks, and goes back to null after her last line.
- `state.closet`: `{ phase, t, outfit }` — `phase` is `closed`, `opening`, `open` or `closing`, `t` the seconds into the clip (each 4.25 s). `state.nearCloset`: true at the bedroom closet; one E press starts `opening`. When it is `open`, `[data-testid=outfits]` shows `[data-testid=outfit-pajamas|swimsuit|casual]` (`aria-pressed` on the picked one) and `[data-testid=outfits-done]`, which starts `closing`.
- Dialogue types out one letter every 32 ms: `[data-testid=dialogue]` has `data-typing` (`1` while typing) and `[data-testid=dialogue-shown]` holds the letters showing so far. A press while typing shows the whole line; the next press moves on.
