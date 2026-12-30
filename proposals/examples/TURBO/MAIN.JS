// Turbo Boost, the example of the tutorial (openmtm2.github.io/extensions/making-extensions).

const REFILL = 4;   // an empty tank takes this many times longer to fill than to use

export default {
  // Each physics step, once for each wheel: 0 front right, 1 front left, 2 rear right, 3 rear left.
  beforeDrive(wheel, truck, game) {
    const { strength, seconds } = game.settings;
    const own = truck.data;                       // kept for this truck until the race ends
    if (own.left === undefined) {
      own.left = seconds;
      own.ready = true;
    }

    if (wheel.index === 0) {                      // the tank is the truck's, so count it once a step
      if (!truck.action) own.ready = true;        // an empty tank needs the key let go first
      own.on = own.ready && truck.action && truck.throttle > 0;
      own.left += own.on ? -game.dt : game.dt / REFILL;
      if (own.left <= 0) own.ready = false;
      own.left = Math.max(0, Math.min(seconds, own.left));
    }

    if (own.on) wheel.torqueScale *= 1 + strength / 100;
  },

  // For each picture: a flame behind the truck.
  effects(truck) {
    if (!truck.data.on) return;
    for (const x of [-1.5, 1.5]) {
      truck.puff({ x, y: 0, z: truck.hull.back, vz: truck.forwardSpeed - 10, color: [4, 1.5, 0.3], size: 0.5, grow: 1, life: 0.2 });
    }
  },

  // For each picture: the tank, at the bottom of the screen.
  hud(screen, truck, game) {
    if (!game.settings.gauge) return;
    const full = (truck.data.left ?? game.settings.seconds) / game.settings.seconds;
    const panel = screen.panel({ side: "center", level: "bottom", y: 12, width: 120, height: 26 });
    panel.rect(0, 0, 120, 26, { color: [0, 0, 0], opacity: 0.6 });
    panel.text("TURBO", 60, 8, { align: "center" });
    panel.rect(6, 17, 108 * full, 4, { color: truck.data.on ? [1, 0.5, 0] : [0.3, 0.8, 1] });
  },
};
