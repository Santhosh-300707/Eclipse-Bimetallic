import { CONFIG } from "../core/config.js";
import { getLightingAtPoint } from "./lighting.js";
import { classifyTempState } from "./temperature.js";

/**
 * Creates the bimetallic network layout for each of the 5 game levels.
 */
export function createBimetallicNetwork(level = 1) {
  const W = CONFIG.WORLD.WIDTH;
  const H = CONFIG.WORLD.HEIGHT;

  const blueprints = {
    1: [
      { id: "N1", x: W * 0.34, y: H * 0.56, temp: 30, targetAngle: 0.25, tolerance: 0.16, connectsTo: ["N2"], isSource: true },
      { id: "N2", x: W * 0.66, y: H * 0.56, temp: 70, targetAngle: -0.25, tolerance: 0.16, connectsTo: [] },
    ],
    2: [
      { id: "N1", x: W * 0.28, y: H * 0.54, temp: 25, targetAngle: 0.35, tolerance: 0.15, connectsTo: ["N2"], isSource: true },
      { id: "N2", x: W * 0.50, y: H * 0.42, temp: 50, targetAngle: 0.0, tolerance: 0.15, connectsTo: ["N3"] },
      { id: "N3", x: W * 0.72, y: H * 0.54, temp: 75, targetAngle: -0.35, tolerance: 0.15, connectsTo: [] },
    ],
    3: [
      { id: "N1", x: W * 0.24, y: H * 0.60, temp: 20, targetAngle: 0.30, tolerance: 0.14, connectsTo: ["N2"], isSource: true },
      { id: "N2", x: W * 0.42, y: H * 0.40, temp: 80, targetAngle: -0.20, tolerance: 0.14, connectsTo: ["N3"] },
      { id: "N3", x: W * 0.60, y: H * 0.60, temp: 35, targetAngle: 0.20, tolerance: 0.14, connectsTo: ["N4"] },
      { id: "N4", x: W * 0.78, y: H * 0.42, temp: 65, targetAngle: -0.30, tolerance: 0.14, connectsTo: [] },
    ],
    4: [
      { id: "N1", x: W * 0.22, y: H * 0.50, temp: 15, targetAngle: 0.35, tolerance: 0.13, connectsTo: ["N2", "N3"], isSource: true },
      { id: "N2", x: W * 0.48, y: H * 0.34, temp: 75, targetAngle: -0.25, tolerance: 0.13, connectsTo: ["N4"] },
      { id: "N3", x: W * 0.48, y: H * 0.64, temp: 30, targetAngle: 0.25, tolerance: 0.13, connectsTo: ["N4"] },
      { id: "N4", x: W * 0.78, y: H * 0.50, temp: 55, targetAngle: 0.0, tolerance: 0.13, connectsTo: [] },
    ],
    5: [
      { id: "N1", x: W * 0.20, y: H * 0.58, temp: 20, targetAngle: 0.38, tolerance: 0.12, connectsTo: ["N2"], isSource: true },
      { id: "N2", x: W * 0.36, y: H * 0.36, temp: 80, targetAngle: -0.32, tolerance: 0.12, connectsTo: ["N3"] },
      { id: "N3", x: W * 0.52, y: H * 0.56, temp: 45, targetAngle: 0.0, tolerance: 0.12, connectsTo: ["N4"] },
      { id: "N4", x: W * 0.68, y: H * 0.36, temp: 25, targetAngle: 0.32, tolerance: 0.12, connectsTo: ["N5"] },
      { id: "N5", x: W * 0.82, y: H * 0.58, temp: 75, targetAngle: -0.38, tolerance: 0.12, connectsTo: [] },
    ],
  };

  const defs = blueprints[level] || blueprints[1];
  const nodes = defs.map((d) => ({
    id: d.id,
    x: d.x,
    y: d.y,
    radius: 34,
    temperature: d.temp,       // 0..100
    neutralTemp: 50,
    sensitivity: 0.012,        // radians per degree from neutral
    bendAngle: (d.temp - 50) * 0.012,
    targetAngle: d.targetAngle,
    tolerance: d.tolerance,
    aligned: false,
    active: false,
    isSource: Boolean(d.isSource),
    connectsTo: [...d.connectsTo],
    inRange: false,
  }));

  return {
    level,
    nodes,
    activeCount: 0,
    totalCount: nodes.length,
    complete: false,
  };
}

/**
 * Updates thermal bending, player interaction pulses, alignment,
 * and network activation/connection validation.
 */
export function updateBimetallicNetwork(network, player, eclipse, dt, interactPressed, time = 0) {
  if (!network || !Array.isArray(network.nodes)) return;

  const nodeMap = new Map(network.nodes.map((n) => [n.id, n]));

  for (const node of network.nodes) {
    // Dynamic eclipse lighting drives temperature directly
    const light = getLightingAtPoint(node.x, node.y, eclipse, time);
    node.lightZone = light.zone;
    node.lightIntensity = light.intensity;
    node.temperature = Math.max(0, Math.min(100, node.temperature + light.thermalDelta * dt));
    const thermal = classifyTempState(node.temperature, light.thermalDelta);
    node.tempState = thermal.id;
    node.tempColor = thermal.color;

    // Check player proximity
    const distPlayer = Math.hypot(player.x - node.x, player.y - node.y);
    node.inRange = distPlayer <= node.radius + player.radius + 44;

    // Interactive thermal pulse nudges node temperature toward target bend
    if (node.inRange && interactPressed) {
      const targetTemp = node.neutralTemp + node.targetAngle / node.sensitivity;
      const delta = targetTemp - node.temperature;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), 18);
      node.temperature = Math.max(0, Math.min(100, node.temperature + step));
    }

    // Reliable thermal bending formula
    const desiredAngle = (node.temperature - node.neutralTemp) * node.sensitivity;
    node.bendAngle += (desiredAngle - node.bendAngle) * (1 - Math.exp(-10 * dt));

    // Alignment check
    node.aligned = Math.abs(node.bendAngle - node.targetAngle) <= node.tolerance;
    node.active = false;
  }

  // Network validation via BFS from aligned source nodes
  const queue = [];
  for (const node of network.nodes) {
    if (node.isSource && node.aligned) {
      node.active = true;
      queue.push(node);
    }
  }

  while (queue.length > 0) {
    const current = queue.shift();
    for (const targetId of current.connectsTo) {
      const next = nodeMap.get(targetId);
      if (next && next.aligned && !next.active) {
        next.active = true;
        queue.push(next);
      }
    }
  }

  network.activeCount = network.nodes.filter((n) => n.active).length;
  network.totalCount = network.nodes.length;
  network.complete = network.totalCount > 0 && network.activeCount === network.totalCount;
}
