import { describe, expect, it } from "vitest";
import { circleBlocked } from "@/game/sim/collision";
import {
  DOORS,
  DOOR_HOLD_SECONDS,
  createDoorHold,
  goThroughDoor,
  inDoorZone,
  stepDoorHold,
} from "@/game/sim/door";
import { PLAYER_RADIUS, createPlayer, stepPlayer } from "@/game/sim/player";

describe("door prompt zone", () => {
  it("covers the floor in front of the entry door", () => {
    expect(inDoorZone(1.6, 0.95)).toBe(true);
    expect(inDoorZone(2.4, 1.85)).toBe(true);
    expect(inDoorZone(2.0, 1.39)).toBe(true);
  });

  it("is off just outside it and at the spawn point", () => {
    expect(inDoorZone(1.59, 1.39)).toBe(false);
    expect(inDoorZone(2.41, 1.39)).toBe(false);
    expect(inDoorZone(2.0, 0.94)).toBe(false);
    expect(inDoorZone(2.0, 1.86)).toBe(false);
    const p = createPlayer();
    expect(inDoorZone(p.x, p.z)).toBe(false);
  });

  it("can be stood in", () => {
    expect(circleBlocked(2.0, 1.39, PLAYER_RADIUS)).toBe(false);
    // and the door itself is solid
    expect(circleBlocked(2.4, 1.39, PLAYER_RADIUS)).toBe(true);
  });
});

describe("going through the door", () => {
  it("takes her from the bedroom door into the living room", () => {
    const p = { ...createPlayer(), x: 2.0, z: 1.39 };
    expect(goThroughDoor(p)).toBe(DOORS.bedroom[0]);
    expect(p.room).toBe("living");
    // she arrives on free floor, right at the living room's side of the door
    expect(circleBlocked(p.x, p.z, PLAYER_RADIUS, "living")).toBe(false);
    expect(inDoorZone(p.x, p.z, "living")).toBe(true);
  });

  it("leads back to the bedroom from the living room side", () => {
    const p = { ...createPlayer(), x: 2.0, z: 1.39 };
    goThroughDoor(p);
    expect(goThroughDoor(p)).toBe(DOORS.living[0]);
    expect(p.room).toBe("bedroom");
    expect(circleBlocked(p.x, p.z, PLAYER_RADIUS)).toBe(false);
    expect(inDoorZone(p.x, p.z)).toBe(true);
  });

  it("does nothing away from a door", () => {
    const p = createPlayer();
    expect(goThroughDoor(p)).toBeNull();
    expect(p).toEqual(createPlayer());
  });

  it("keeps her inside the living room walls and out of its furniture", () => {
    for (let dir = 0; dir < 16; dir++) {
      const p = { ...createPlayer(), x: 2.0, z: 1.39 };
      goThroughDoor(p);
      const camYaw = (dir / 16) * Math.PI * 2;
      for (let i = 0; i < 20 * 20; i++) {
        stepPlayer(p, { fwd: 1, strafe: 0, sprint: true }, camYaw, 0.05);
        expect(circleBlocked(p.x, p.z, PLAYER_RADIUS, "living")).toBe(false);
      }
      expect(Math.abs(p.x)).toBeLessThan(2.6);
      expect(p.z).toBeGreaterThan(-5.06);
      expect(p.z).toBeLessThan(4.45);
    }
  });
});

describe("the green door to the washroom", () => {
  it("answers on the bedroom floor from -0.72, 1.52 to -1.51, 1.75", () => {
    expect(inDoorZone(-0.72, 1.52)).toBe(true);
    expect(inDoorZone(-1.51, 1.75)).toBe(true);
    expect(inDoorZone(-1.1, 1.6)).toBe(true);
    expect(inDoorZone(-0.71, 1.6)).toBe(false);
    expect(inDoorZone(-1.52, 1.6)).toBe(false);
    expect(inDoorZone(-1.1, 1.51)).toBe(false);
    expect(circleBlocked(-1.1, 1.6, PLAYER_RADIUS)).toBe(false);
  });

  it("takes her into the washroom, and the washroom's door brings her back", () => {
    const p = { ...createPlayer(), x: -1.1, z: 1.6 };
    expect(goThroughDoor(p)).toBe(DOORS.bedroom[1]);
    expect(p.room).toBe("washroom");
    expect(circleBlocked(p.x, p.z, PLAYER_RADIUS, "washroom")).toBe(false);
    expect(inDoorZone(p.x, p.z, "washroom")).toBe(true);
    expect(goThroughDoor(p)).toBe(DOORS.washroom[0]);
    expect(p.room).toBe("bedroom");
    expect(circleBlocked(p.x, p.z, PLAYER_RADIUS)).toBe(false);
    expect(inDoorZone(p.x, p.z)).toBe(true);
  });

  it("keeps her inside the washroom walls and out of its fixtures", () => {
    for (let dir = 0; dir < 16; dir++) {
      const p = { ...createPlayer(), x: -1.1, z: 1.6 };
      goThroughDoor(p);
      const camYaw = (dir / 16) * Math.PI * 2;
      for (let i = 0; i < 20 * 10; i++) {
        stepPlayer(p, { fwd: 1, strafe: 0, sprint: true }, camYaw, 0.05);
        expect(circleBlocked(p.x, p.z, PLAYER_RADIUS, "washroom")).toBe(false);
      }
      expect(Math.abs(p.x)).toBeLessThan(1.7);
      expect(Math.abs(p.z)).toBeLessThan(1.45);
    }
  });
});

describe("holding E at the door", () => {
  const DT = 1 / 60;
  const hold = (h: ReturnType<typeof createDoorHold>, seconds: number, atDoor = true) => {
    let opened = 0;
    for (let i = 0; i < Math.round(seconds / DT); i++) if (stepDoorHold(h, true, atDoor, DT)) opened++;
    return opened;
  };

  it("takes 0.7 seconds of holding to open", () => {
    expect(DOOR_HOLD_SECONDS).toBe(0.7);
    const h = createDoorHold();
    expect(hold(h, 0.6)).toBe(0);
    expect(h.held).toBeCloseTo(0.6, 2);
    expect(hold(h, 0.2)).toBe(1);
  });

  it("empties the bar when E is let go early", () => {
    const h = createDoorHold();
    hold(h, 0.5);
    stepDoorHold(h, false, true, DT);
    expect(h.held).toBe(0);
    expect(hold(h, 0.6)).toBe(0);
  });

  it("does not fill away from a door", () => {
    const h = createDoorHold();
    expect(hold(h, 3, false)).toBe(0);
    expect(h.held).toBe(0);
  });

  it("opens once per hold: E must be let go before the next door", () => {
    const h = createDoorHold();
    expect(hold(h, 6)).toBe(1);
    stepDoorHold(h, false, true, DT);
    expect(hold(h, 1.6)).toBe(1);
  });
});
