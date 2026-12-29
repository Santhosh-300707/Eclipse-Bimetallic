import { CONFIG } from "../core/config.js";

/**
 * Creates the 5 interactive puzzle objects for the observatory level:
 * - Light Switch (toggles beam)
 * - Reflector Mirror (rotates beam angle)
 * - Thermal Panel (radiates heat/cooling)
 * - Circuit Switch (toggles relay gate)
 * - Light Receiver (activates when lit by aligned switch + mirror)
 */
export function createPuzzleObjects(level = 1) {
  const W = CONFIG.WORLD.WIDTH;
  const H = CONFIG.WORLD.HEIGHT;

  return [
    {
      id: "SW-L",
      type: "light_switch",
      label: "LIGHT SWITCH",
      x: W * 0.16,
      y: H * 0.72,
      radius: 22,
      active: false,
      inRange: false,
    },
    {
      id: "MIR-1",
      type: "mirror",
      label: "MIRROR",
      x: W * 0.32,
      y: H * 0.72,
      radius: 24,
      angle: 0, // 0, 1, 2, 3 (steps of 45 deg; 1 = aligned to receiver)
      targetAngleStep: 1,
      aligned: false,
      inRange: false,
    },
    {
      id: "TH-1",
      type: "thermal_panel",
      label: "THERMAL PANEL",
      x: W * 0.50,
      y: H * 0.72,
      radius: 24,
      mode: level % 2 === 0 ? "COOL" : "HEAT",
      active: false,
      inRange: false,
    },
    {
      id: "SW-C",
      type: "circuit_switch",
      label: "CIRCUIT SWITCH",
      x: W * 0.68,
      y: H * 0.72,
      radius: 22,
      active: false,
      inRange: false,
    },
    {
      id: "RCV-1",
      type: "light_receiver",
      label: "LIGHT RECEIVER",
      x: W * 0.84,
      y: H * 0.72,
      radius: 26,
      powered: false,
      inRange: false,
    },
  ];
}

/**
 * Updates proximity checks, player interactions, thermal radiation,
 * and light-switch -> mirror -> receiver chain validation.
 */
export function updatePuzzleObjects(objects, player, network, dt, interactPressed) {
  if (!Array.isArray(objects)) return;

  const lightSwitch = objects.find((o) => o.type === "light_switch");
  const mirror = objects.find((o) => o.type === "mirror");
  const thermalPanel = objects.find((o) => o.type === "thermal_panel");
  const circuitSwitch = objects.find((o) => o.type === "circuit_switch");
  const receiver = objects.find((o) => o.type === "light_receiver");

  for (const obj of objects) {
    const dist = Math.hypot(player.x - obj.x, player.y - obj.y);
    obj.inRange = dist <= obj.radius + player.radius + 36;

    if (obj.inRange && interactPressed) {
      if (obj.type === "light_switch" || obj.type === "circuit_switch" || obj.type === "thermal_panel") {
        obj.active = !obj.active;
      } else if (obj.type === "mirror") {
        obj.angle = (obj.angle + 1) % 4;
      }
    }
  }

  // Update mirror alignment
  if (mirror) {
    mirror.aligned = mirror.angle === mirror.targetAngleStep;
  }

  // Thermal panel gently warms/cools nearby player when active
  if (thermalPanel && thermalPanel.active) {
    const delta = thermalPanel.mode === "HEAT" ? 12 : -12;
    if (typeof player.temperature === "number" && Math.hypot(player.x - thermalPanel.x, player.y - thermalPanel.y) < 160) {
      player.temperature = Math.max(0, Math.min(100, player.temperature + delta * dt));
    }
    if (network && Array.isArray(network.nodes)) {
      for (const node of network.nodes) {
        if (Math.hypot(node.x - thermalPanel.x, node.y - thermalPanel.y) < 220) {
          node.temperature = Math.max(0, Math.min(100, node.temperature + delta * 0.4 * dt));
        }
      }
    }
  }

  // Light receiver powers up when light switch is ON, mirror is aligned, and circuit switch is ON
  if (receiver) {
    receiver.powered = Boolean(
      lightSwitch && lightSwitch.active &&
      mirror && mirror.aligned &&
      circuitSwitch && circuitSwitch.active
    );
  }
}
