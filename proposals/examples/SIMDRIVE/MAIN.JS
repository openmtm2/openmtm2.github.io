/*
  Simulation Drivetrain: OpenMetalCrush pull request 58, by Dmitri (och-dx), as an extension.
  Feet, seconds, radians, slugs, pounds of force. The truck's numbers are the pull request's estimates; a 4x4 Evolution
  vehicle under its own physics brings most of its own (`truck.evo`).
*/

const RPM = 60 / (2 * Math.PI), GRAVITY = 32.174;
const PARK = -2, REVERSE = -1, FIRST = 1;
/** The transmission's gears, first to fifth. */
const GEARS = [2.46, 1.46, 1, 0.8, 0.65], REVERSE_RATIO = -2;
const SHIFT_SECONDS = 0.15, IDLE = 800;
const EFFICIENCY = 0.96 * 0.97 * 0.95;
/** Torque in lb-ft at engine speeds: the 1,580 hp methanol V8, and a 6.6 liter competition diesel. */
const PETROL = [[800, 600], [2200, 960], [4200, 1250], [6500, 1140], [8500, 1580 * 5252 / 8500], [8800, 0]];
const DIESEL = [[800, 520], [1500, 1100], [2200, 1750], [2800, 2000], [3400, 1830], [4200, 1200 * 5252 / 4200], [4800, 1080], [5200, 0]];
/** Three wet discs on each rear hub, both faces: clamp, friction, radius and hub reduction. */
const PARKING = 6 * 24500 * 0.10 * 0.80 * 6.4;
/** What each differential evens out: front left against right, front against rear, rear left against right. */
const AXES = [[1, -1, 0, 0], [0.5, 0.5, -0.5, -0.5], [0, 0, 1, -1]];

const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
const drag = (w) => 8 + 0.65 * Math.abs(w) + 0.065 * w * w;
const cornering = (angle) => Math.tanh(4.5 * angle);

function curve(points, rpm) {
  for (let i = 1; i < points.length; i++) {
    const [b, y] = points[i];
    if (rpm > b) continue;
    const [a, x] = points[i - 1];
    return x + (y - x) * clamp((rpm - a) / (b - a), 0, 1);
  }
  return 0;
}

/** A monster truck as the solver wants it, from the truck's settings. */
function monster(s) {
  const kinds = [s.frontDiff, s.centerDiff, s.rearDiff], preload = [s.frontPreload, s.centerPreload, s.rearPreload];
  const stall = s.stall * (s.diesel ? 0.7 : 1);
  const torque = s.diesel ? (rpm) => Math.min(curve(DIESEL, rpm), 1200 * 5252 / Math.max(1, rpm)) : (rpm) => curve(PETROL, rpm) * s.power / 1580;
  return {
    stall, torque, stallTorque: torque(stall),
    redline: s.diesel ? 5200 : 8800,
    gears: GEARS, reverse: REVERSE_RATIO, wheelsLb: [700, 700, 800, 800],
    // The engine's weight and losses against the monster truck's, and the share of its weight the brakes hold it by.
    scale: 1, brakes: 0.85, parking: () => PARKING, resistance: drag,
    finalRatio: s.finalRatio * (s.diesel ? 0.6 : 1),
    capacity: kinds.map((kind, i) => (kind === "open" ? 0 : kind === "limited" ? preload[i] : Infinity)),
    front: s.centerDiff === "locked" ? 0.5 : s.frontShare / 100,
    bias: s.brakeBias / 100,
    top: s.fiveSpeed ? 5 : 3,
    // Turbine speed and engine speed to change up at, then to change down at.
    schedule: s.diesel ? [4250, 4500, 1850, 2600] : [7200, 7600, 3500, 4500],
  };
}

/** The transfer case's places in the order of its key, and those a vehicle has, the first the one it starts in. */
const TRANSFERS = ["2wd", "4high", "4low"];
function transfersOf(e) {
  if (e.driveType === 0 || e.torqueShare.some((share) => share <= 0)) return ["2wd"];
  return ["4high", ...(e.lowRange > 1.01 ? ["4low"] : []), ...(e.driveType === 2 ? [] : ["2wd"])];
}

/** Two cars of the games that drive their front wheels, though their files say the rear ones. */
const FRONT_DRIVEN = ["LRX3002.TRK", "TRAV4D2.TRK"];

/** A 4x4 Evolution vehicle as the solver wants it, from its own figures, in one place of its transfer case. */
function evolution(e, transfer, share) {
  const redline = Math.max(1000, e.redline), most = e.power ?? 1580, table = e.torque;
  const torque = (rpm) => {
    const at = clamp(rpm / 500, 0, table.length - 1), i = Math.floor(at), from = table[i] ?? 0;
    return Math.min(Math.max(0, from + ((table[i + 1] ?? from) - from) * (at - i)), most * 5252 / Math.max(1, rpm));
  };
  const stall = Math.min(redline, clamp(0.4 * redline, 1100, 3500)), stallTorque = torque(stall);
  const finalRatio = e.finalDrive * (transfer === "4low" ? e.lowRange : 1), two = transfer === "2wd", total = share[0] + share[1];
  const front = two ? (share[0] > 0 && share[1] <= 0 ? 1 : 0) : total > 0 ? clamp(share[0] / total, 0, 1) : 0.5;
  // The files say what kind each differential is, not how hard it holds: estimated from the torque that reaches it.
  const peak = Math.max(0, ...table) * finalRatio;
  const holds = (axle, part) => (e.diffType[axle] > 0 ? peak * part * clamp(e.diffBias[axle], 0.1, 4) * (e.diffType[axle] === 2 ? 0.3 : 0.12) : 0);
  return {
    stall, torque, stallTorque, redline, finalRatio, front,
    gears: e.gears, reverse: e.reverse, wheelsLb: [0, 0, 0, 0].fill(e.axleWeight * 0.2),
    scale: clamp(stallTorque / 1250, 0.04, 1.5), brakes: e.brakeForce * 0.8, bias: e.brakeFront,
    parking: (weight, r) => 0.5 * weight * r, resistance: (w, weight, r) => drag(w * r / 3) * weight / 12000 * r / 3,
    capacity: [holds(0, front), 0, holds(1, 1 - front)],
    // The kind that sends more to the other axle as one spins.
    adaptive: e.driveType === 2 && !two && front > 0 && front < 1 ? peak * 0.5 : 0,
    top: e.gears.length, upshift: e.upshiftRpm, downshift: e.downshiftRpm,
  };
}

/** What the solver works with, made once for the truck, or for each place of its transfer case, and kept with it. */
function setupFor(truck) {
  const state = truck.data, e = truck.evo;
  if (!e) return (state.setup ??= monster(truck.settings));
  state.transfers ??= transfersOf(e);
  // The key goes round all three places: past those the vehicle has not.
  while (!state.transfers.includes(truck.transfer)) truck.transfer = TRANSFERS[(TRANSFERS.indexOf(truck.transfer) + 1) % 3];
  const turned = FRONT_DRIVEN.includes(truck.file) && !truck.settings.rearDrive;
  const setup = ((state.setups ??= {})[truck.transfer] ??= evolution(e, truck.transfer, turned ? [e.torqueShare[1], e.torqueShare[0]] : e.torqueShare));
  if (setup.adaptive) {
    const w = truck.wheels, slip = Math.abs((w[0].spin + w[1].spin - w[2].spin - w[3].spin) * 0.5);
    setup.capacity[1] = setup.adaptive * slip / (4 + slip);
  }
  return setup;
}
const ratioOf = (gear, { gears, reverse }) => (gear >= FIRST ? gears[gear - 1] ?? 0 : gear === REVERSE ? reverse : 0);

/** 4x4 Evolution's automatic: engine speed, and the road speed that goes with it in the gear. A gear asked for is held to the limiter. */
function evolutionShift(truck, state, setup) {
  const { redline, upshift, downshift, top, finalRatio } = setup, before = truck.gear;
  if (before < FIRST) return;
  const reached = (gear, rpm) => { const ratio = ratioOf(gear, setup) * finalRatio; return ratio === 0 ? Infinity : rpm / RPM * truck.tireRadius / ratio; };
  const up = state.held ? Math.max(upshift, redline - 250) : upshift, rpm = truck.rpm >= redline - 1 ? Math.max(up, truck.rpm) : truck.rpm;
  if (rpm >= up && before < top && reached(before, up) < truck.forwardSpeed) truck.gear++;
  else if (rpm < downshift && before > FIRST && truck.forwardSpeed < reached(before, downshift)) truck.gear--;
  if (truck.gear !== before) state.held = false;
}

/** The gear for this step: the driver's, or the automatic's, which reads the driven shafts, so wheelspin counts. */
function shift(truck, state, setup, dt) {
  const before = truck.gear, { top } = setup;
  state.shift = Math.max(0, state.shift - dt);
  if (truck.manualGears || (truck.shiftInAuto && truck.shift !== 0)) {
    const next = clamp(before + Math.sign(truck.shift), PARK, top);
    if (next !== PARK || Math.abs(truck.forwardSpeed) < 0.1) truck.gear = next;
    state.held = !truck.manualGears;
  } else if (state.shift === 0 && truck.evo) evolutionShift(truck, state, setup);
  else if (state.shift === 0) {
    const w = truck.wheels, { front, finalRatio, schedule: [up, trigger, down, low] } = setup;
    const output = 0.5 * finalRatio * RPM * (front * (w[0].spin + w[1].spin) + (1 - front) * (w[2].spin + w[3].spin));
    const turbine = output * ratioOf(before, setup);
    if (before >= FIRST && before < top && turbine > up && truck.rpm > trigger) truck.gear++;
    else if (before > FIRST && before <= top && turbine < down && truck.rpm < low && output * ratioOf(before - 1, setup) < up) truck.gear--;
  }
  truck.gear = Math.min(truck.gear, top);
  if (truck.gear !== before) state.shift = SHIFT_SECONDS;
}

/** What the diesel recordings turn at, rpm, low to high. */
const DIESEL_AT = [690, 1650, 2790], DIESEL_SOUNDS = ["diesel-low", "diesel-mid", "diesel-high"];
/** A hit the game sounds a knock for, lb, and how far a tire is over when it squeals. */
const IMPACT_LB = 600, SKID = 0.975;
const FLAME_SECONDS = 0.19;
const toward = (now, goal, dt, tau) => now + (goal - now) * (1 - Math.exp(-dt / tau));
const between = (a, b) => a + (b - a) * Math.random();

/** The diesel in the place of the game's engine: two recordings at a time, one fading into the other as it revs. */
function dieselSound(truck, state, dt) {
  truck.engineVolume = 0;
  state.heardRpm = toward(state.heardRpm ?? truck.rpm, truck.rpm, dt, 0.038);
  state.heardLoad = toward(state.heardLoad ?? truck.throttle, truck.throttle, dt, 0.065);
  // Under a hit or a slide it steps back, so those are heard.
  state.hitFor = truck.hit > IMPACT_LB ? 0.3 : Math.max(0, (state.hitFor ?? 0) - dt);
  const skids = truck.wheels.some((w) => !w.front && w.slide >= SKID);
  const goal = state.hitFor > 0 ? 0.28 : skids ? 0.48 : 1, before = state.room ?? 1;
  state.room = toward(before, goal, dt, goal < before ? 0.008 : 0.2);
  const rev = clamp((state.heardRpm - 850) / (8500 - 850), 0, 1), [low, mid, high] = DIESEL_AT;
  const at = low + rev * (high - low), i = at > mid ? 1 : 0, fade = (at - DIESEL_AT[i]) / (DIESEL_AT[i + 1] - DIESEL_AT[i]) * Math.PI / 2;
  const level = 0.97 * state.room * (0.88 + (0.42 * clamp(state.heardLoad, 0, 1) - 0.22) * Math.min(1, rev * 6));
  truck.sound(DIESEL_SOUNDS[i], Math.cos(fade) * level, at / DIESEL_AT[i]);
  truck.sound(DIESEL_SOUNDS[i + 1], Math.sin(fade) * level, at / DIESEL_AT[i + 1]);
}

/** Flames and smoke from two outlets just behind the rear of the hull. */
function exhaust(truck, state, s, nitrous, dt) {
  const before = state.exhaustGear;
  state.exhaustGear = truck.gear;
  if (truck.carried || truck.gear < FIRST) { state.flameFor = 0; return; }
  if (before >= FIRST && before !== truck.gear && truck.rpm > 1700) state.flameFor = FLAME_SECONDS;
  const fire = s.flames && (nitrous || state.flameFor > 0), smoke = s.smoke && truck.throttle > 0.77 && truck.brakeRear < 0.05;
  state.flameFor = Math.max(0, (state.flameFor ?? 0) - dt);
  if (!fire && !smoke) return;
  const every = fire ? 1 / 60 : 1 / 28;
  state.exhaustClock = (state.exhaustClock ?? 0) + Math.min(dt, 0.08);
  if (state.exhaustClock < every) return;
  state.exhaustClock %= every;
  const wide = clamp(Math.abs(truck.wheels[2].x) * 0.62, 1, 3.5), y = -0.35, rear = Math.min(truck.hull.back, truck.wheels[2].z - 2) - 0.15;
  for (const side of [-1, 1]) {
    if (smoke) {
      truck.puff({ x: side * wide, y, z: rear, vy: 3, vz: truck.forwardSpeed * 0.34 - 14, color: [0.013, 0.012, 0.011],
        size: 0.63 * between(1.5, 2.2), grow: 3.15, life: 0.61 * between(1.3, 2.4), opacity: 0.79, rise: 3.6, drag: 1.6 });
    }
    if (!fire) continue;
    // A bright core and an orange plume that flickers behind it, both moving with the truck.
    const length = (nitrous ? 3.1 : 1.8) * between(0.75, 1.25);
    for (let j = 4; j >= 0; j--) {
      const u = j / 4;
      truck.puff({ x: side * wide + u * between(-0.11, 0.11), y: y + u * between(-0.11, 0.24), z: rear - u * length, vz: truck.forwardSpeed - 8,
        color: j === 0 ? [15, 14, 9] : [13, 4 * (1 - u) + 0.4, 0.08], size: (1 - 0.56 * u) * between(0.55, 0.74), grow: 0.09 * (1 - 0.56 * u),
        life: between(0.065, 0.095), opacity: 1, rise: 0.5, drag: 0 });
    }
  }
}

/** The three colors of the readout, and how it is made smaller than the pull request's: the screen here is 480 high. */
const DRIVE = [0.29, 0.894, 0.824], ROAD = [1, 0.745, 0.373], DIM = [0.694, 0.757, 0.824], READOUT = 0.6;
const signed = (v) => (Math.abs(v) < 0.5 ? "0" : `${v > 0 ? "+" : ""}${v.toFixed(0)}`);

/** The torque that drives each wheel, the torque the road takes from it, and its speed. */
function readout(screen, wheels) {
  const k = READOUT, panel = screen.panel({ side: "left", level: "middle", x: 8, width: 284 * k, height: 168 * k });
  const write = (text, x, y, align, size, color) => panel.text(text, x * k, y * k, { align, size: size * k, color });
  const bar = (x0, x1, y, height, color) => panel.rect(Math.min(x0, x1) * k, y * k, Math.abs(x1 - x0) * k, height * k, { color });
  panel.rect(0, 0, 284 * k, 168 * k, { color: [0.035, 0.063, 0.098], opacity: 0.886 });
  write("WHEEL TORQUE", 11, 15, "left", 14, [1, 1, 1]);
  write("lb-ft", 273, 15, "right", 11, DIM);
  write("DRIVE", 73, 36, "center", 12, DRIVE);
  write("ROAD", 169, 36, "center", 12, ROAD);
  write("RPM", 272, 36, "right", 12, DIM);
  const scale = Math.max(30000, ...wheels.flatMap(([drive, road]) => [Math.abs(drive), Math.abs(road)]));
  [["FL", 1], ["FR", 0], ["RL", 3], ["RR", 2]].forEach(([name, i], row) => {
    const y = 56 + row * 28, [drive, road, rpm] = wheels[i];
    write(name, 10, y, "left", 13, [1, 1, 1]);
    for (const [x, torque, color] of [[73, drive, DRIVE], [169, road, ROAD]]) {
      write(signed(torque), x, y, "center", 13, color);
      bar(x - 42, x + 42, y + 9, 4, [0.231, 0.294, 0.361]);
      bar(x, x + 42 * torque / scale, y + 9, 4, color);
      bar(x - 0.5, x + 0.5, y + 8, 6, [1, 1, 1]);
    }
    write(signed(rpm), 272, y, "right", 14, rpm <= -0.5 ? ROAD : [1, 1, 1]);
  });
}

export default {
  setupTruck(truck) {
    const s = truck.settings, e = truck.evo;
    if (e) {
      // The file's own springs unless the Garage has the player's, and dampers for the weight on each wheel.
      const springs = e.springs ?? truck.springs, share = clamp(e.frontWeight, 0.05, 0.95), mass = truck.weight / GRAVITY;
      truck.springScale = springs.map((k, i) => k / truck.springs[i]);
      truck.damperScale = [share, 1 - share].map((part, i) => 2 * 0.47 * Math.sqrt(springs[i] * mass * 0.5 * part) / truck.dampers[i]);
      return;
    }
    truck.weight = 12000;
    truck.damperScale = s.damping;
    truck.gears = s.fiveSpeed ? 5 : 3;
  },

  driveline(truck, game) {
    const s = truck.settings, dt = game.dt, state = truck.data, setup = setupFor(truck);
    state.turbine ??= 0;
    state.shift ??= 0;
    if (dt <= 0) return;
    shift(truck, state, setup, dt);
    const parked = truck.gear === PARK;
    const brakeFront = parked ? 1 : truck.brakeFront, brakeRear = parked ? 1 : truck.brakeRear;
    const { redline, torque, stall, stallTorque, capacity: capacities, front, bias, scale } = setup;
    const { handbrake, mass, yawInertia: inertia, wheels } = truck, r = truck.tireRadius;
    const throttle = clamp(truck.throttle, 0, 1), free = !handbrake && brakeFront === 0 && brakeRear === 0;
    truck.driving = (truck.gear === REVERSE || truck.gear >= FIRST) && throttle > 0 && free;

    const ratio = ratioOf(truck.gear, setup) * setup.finalRatio;
    // The engine and the turbine are apart from the wheels, whose own weight is all that turns at the hubs.
    const inv = setup.wheelsLb.map((lb) => 1 / Math.max(0.01, 0.7 * lb / GRAVITY * r * r));
    const geared = [front, front, 1 - front, 1 - front].map((k) => k * ratio * 0.5);
    const crankI = 1.8 * scale, turbineI = 0.25 * crankI;
    const wheelInv = geared[0] * geared[0] * inv[0] + geared[1] * geared[1] * inv[1] + geared[2] * geared[2] * inv[2] + geared[3] * geared[3] * inv[3];
    const omega = wheels.map((w) => w.spin), grip = wheels.map((w) => (w.onGround ? Math.max(0, w.grip) : 0));
    // What of each wheel does not change within the step.
    const arm = wheels.map((w) => w.z * w.steerSin - w.x * w.steerCos), sideArm = wheels.map((w) => w.z * w.steerCos + w.x * w.steerSin);
    const longInv = arm.map((a, i) => 1 / (1 / mass + a * a / inertia + r * r * inv[i]));
    const sideMass = sideArm.map((a) => 1 / (1 / mass + a * a / inertia));
    const sideGoal = wheels.map((w, i) => Math.abs(cornering(Math.atan2(w.sideSpeed, Math.max(10, Math.abs(w.roadSpeed)))) * grip[i]));
    const long = [0, 0, 0, 0], side = [0, 0, 0, 0], driven = [0, 0, 0, 0], parking = handbrake ? setup.parking(truck.weight, r) : 0;
    let shaft = clamp(truck.rpm, IDLE, redline) / RPM, turbine = state.turbine, reaction = 0, dvx = 0, dvz = 0, dyaw = 0;

    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, passes = handbrake ? 32 : 10;
    const brakeCap = wheels.map((w, i) => {
      const pedal = i < 2 ? brakeFront * bias : brakeRear * (1 - bias);
      return ((pedal * setup.brakes * truck.weight + 0.018 * grip[i]) * r + (i >= 2 ? parking : 0)) * h;
    });
    for (let sub = 0; sub < n; sub++) {
      const before = omega.slice(), rpm = shaft * RPM;
      let boost = 0;
      if (ratio > 0 && free) {
        const blower = s.supercharger ? 0.5 * clamp(rpm / (0.5 * redline), 0.3, 1) : 0, nitrous = s.nitrous && truck.action ? 0.5 : 0;
        boost = Math.min(0.8, blower + nitrous) * clamp((redline - rpm) / (0.06 * redline), 0, 1);
      }
      const engine = rpm >= redline ? 0 : torque(rpm) * throttle * (s.powerShare / 100) * (1 + boost);
      const losses = Math.max(0, rpm - IDLE) * 0.035 * (1 - throttle) * scale;
      shaft = Math.min(shaft + h * (engine - losses) / crankI, redline / RPM);

      // The torque converter, then the clutch of the gear, which takes hold over the shift.
      const speedRatio = clamp(turbine / shaft, 0, 1), multiply = 1 + 0.9 * (1 - speedRatio) ** 2;
      const engaged = clamp(1 - (state.shift - sub * h) / SHIFT_SECONDS, 0, 1);
      const pump = turbine > shaft ? (turbine - shaft) * 2.5 : stallTorque * (rpm / stall) ** 2 * (1 - speedRatio ** 12);
      const capacity = ratio === 0 ? 0 : pump * h, denominator = 1 / crankI + multiply / turbineI;
      const shiftCap = ratio === 0 ? 0 : engaged >= 1 ? Infinity : 2.5 * stallTorque * engaged * h;
      let clutch = 0, gearJ = 0, outputJ = 0;
      const diff = [0, 0, 0], brake = [0, 0, 0, 0], tx = [0, 0, 0, 0], ty = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) omega[i] -= Math.min(setup.resistance(omega[i], truck.weight, r) * h * inv[i], Math.abs(omega[i])) * Math.sign(omega[i]);

      for (let pass = 0; pass < passes; pass++) {
        const wanted = clamp((shaft - turbine) / denominator, (shaft - redline / RPM) * crankI, (shaft - IDLE / RPM) * crankI);
        const total = clamp(clutch + wanted, -capacity, capacity), impulse = total - clutch;
        clutch = total;
        shaft -= impulse / crankI;
        turbine += multiply * impulse / turbineI;

        // Losses in the gears are on the side the power goes to.
        const input = geared[0] * omega[0] + geared[1] * omega[1] + geared[2] * omega[2] + geared[3] * omega[3];
        const turbineFree = turbine + gearJ / turbineI, roadFree = input - outputJ * wheelInv, slipIn = turbineFree - roadFree;
        const k = slipIn * (roadFree + wheelInv * turbineI * turbineFree) >= 0 ? EFFICIENCY : 1 / EFFICIENCY;
        const next = clamp(slipIn / (1 / turbineI + k * wheelInv), -shiftCap, shiftCap), delta = k * next - outputJ;
        turbine -= (next - gearJ) / turbineI;
        gearJ = next;
        outputJ += delta;

        for (let i = 0; i < 4; i++) {
          omega[i] += geared[i] * delta * inv[i];
          const braked = clamp(brake[i] - omega[i] / inv[i], -brakeCap[i], brakeCap[i]);
          omega[i] += (braked - brake[i]) * inv[i];
          brake[i] = braked;
          const w = wheels[i];
          if (!w.onGround) continue;
          const vx = dvx + dyaw * w.z, vz = dvz - dyaw * w.x, rim = omega[i] * r;
          const slip = rim - (w.roadSpeed + vz * w.steerCos + vx * w.steerSin), sideSpeed = w.sideSpeed + vx * w.steerCos - vz * w.steerSin;
          const rolling = Math.max(Math.abs(rim), Math.abs(w.roadSpeed), 10), slipping = Math.abs(slip);
          const slide = clamp((slipping / rolling - 0.15) / 0.85, 0, 1), budget = grip[i] * h * (1 - 0.35 * slide);
          // Near rolling the tire keeps its cornering; sliding, its force is against the way the rubber moves.
          const sideDemand = Math.abs(cornering(Math.atan2(sideSpeed, rolling))), longDemand = Math.min(1, slipping * 6 / rolling);
          const combined = Math.max(1, Math.sqrt(longDemand * longDemand + sideDemand * sideDemand)), part = sideDemand / combined;
          const rollingShare = Math.sqrt(Math.max(0, 1 - part * part)), slidingShare = slipping / Math.max(1e-9, Math.sqrt(slip * slip + sideSpeed * sideSpeed));
          const available = budget * (rollingShare + slide * (slidingShare - rollingShare));
          const pushed = clamp(tx[i] + slip * longInv[i], -available, available), j = pushed - tx[i];
          tx[i] = pushed;
          omega[i] -= j * r * inv[i];
          const left = Math.min(Math.sqrt(Math.max(0, budget * budget - pushed * pushed)), sideGoal[i] * h);
          const held = clamp(ty[i] - (sideSpeed + j * arm[i] * sideArm[i] / inertia) * sideMass[i], -left, left), q = held - ty[i];
          ty[i] = held;
          dvx += (j * w.steerSin + q * w.steerCos) / mass;
          dvz += (j * w.steerCos - q * w.steerSin) / mass;
          dyaw += (arm[i] * j + sideArm[i] * q) / inertia;
        }

        for (const a of [0, 2, 1]) {
          const cap = capacities[a] * h;
          if (capacities[a] === 0) continue;
          const axis = AXES[a];
          let difference = 0, give = 0;
          for (let i = 0; i < 4; i++) { difference += axis[i] * omega[i]; give += axis[i] * axis[i] * inv[i]; }
          const total = clamp(diff[a] - difference / give, -cap, cap), change = total - diff[a];
          diff[a] = total;
          for (let i = 0; i < 4; i++) omega[i] += axis[i] * change * inv[i];
        }
      }
      for (let i = 0; i < 4; i++) {
        // What the hubs give the truck back: the push of the tire, and the change of the wheel's own turning.
        reaction -= (tx[i] * r + (omega[i] - before[i]) / inv[i]) * (wheels[i].onGround ? wheels[i].steerCos : 1);
        long[i] += tx[i];
        driven[i] += geared[i] * outputJ + AXES[0][i] * diff[0] + AXES[1][i] * diff[1] + AXES[2][i] * diff[2];
        side[i] += ty[i];
      }
    }
    state.turbine = turbine;
    truck.rpm = shaft * RPM;
    truck.pitchMoment = reaction / dt;
    for (let i = 0; i < 4; i++) {
      wheels[i].spin = omega[i];
      wheels[i].force = long[i] / dt;
      wheels[i].sideForce = side[i] / dt;
    }
    if (s.readout) state.readout = omega.map((w, i) => [driven[i] / dt, long[i] * r / dt, w * RPM]);
  },

  effects(truck, game) {
    const s = truck.settings, state = truck.data, dt = game.dt;
    const nitrous = s.nitrous && truck.action && !truck.carried && truck.gear >= FIRST && truck.brakeFront === 0 && truck.brakeRear === 0;
    if (s.diesel && !truck.evo) dieselSound(truck, state, dt);
    if (s.supercharger && !truck.carried && truck.rpm > 0) {
      const revs = clamp(truck.rpm / (truck.evo?.redline ?? 8500), 0, 1);
      truck.sound("blower", (0.22 + 0.72 * clamp(truck.throttle, 0, 1)) * (0.49 + 0.51 * revs), 0.24 + 1.44 * revs);
    }
    if (nitrous) truck.sound("nitrous", 1.1);
    if (s.flames || s.smoke) exhaust(truck, state, s, nitrous, dt);
  },

  hud(screen, truck) {
    if (truck.settings.readout && truck.data.readout) readout(screen, truck.data.readout);
  },

  /** Two trucks that meet push each other by what they weigh: a monster truck 12,000 lb, a 4x4 Evolution one its own weight. */
  contact(hit, game) {
    if (game.settings.crashes) for (const truck of hit.trucks) if (truck.vehicle !== "evo") truck.weight = 12000;
  },
};
