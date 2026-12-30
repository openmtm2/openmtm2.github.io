// MTM Drivetrain: OpenMetalCrush pull request 45, by Dmitri (och-dx), as an extension.
// Speeds are in feet a second, spins in radians a second, forces in pounds.

const TWO_PI = Math.PI * 2;
const TEN_MPH = 14.67;
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

// Worked out in beforeDrive and used in afterDrive, which always follows it for the same wheel.
let locked = false;
let launch = 0;

export default {
  beforeDrive(wheel, truck, game) {
    const set = game.settings;

    // The handbrake locks the rear wheels.
    locked = set.handbrake && truck.handbrake && !wheel.front;
    if (locked) wheel.brake = 1;
    if (!wheel.onGround) return;

    const free = !(set.handbrake && truck.handbrake) && wheel.brake === 0;

    // Reverse picked while still rolling forward: read the torque at 4,000 rpm at most, where the engine pulls.
    const reversing = free && truck.manualGears && truck.throttle > 0 && truck.gearRatio < 0 && wheel.roadSpeed > 0;
    if (set.reverseTraction && reversing) wheel.torqueRpm = Math.min(truck.rpm, 4000);

    // 1 at a standstill, 0 from 15 mph.
    launch = free && truck.gearRatio !== 0 && truck.gearRatio * wheel.roadSpeed >= 0
      ? clamp(1 - truck.speed / (1.5 * TEN_MPH), 0, 1) : 0;
    if (set.launchTorque) wheel.torqueScale = 1 + 0.3 * launch * truck.throttle;
  },

  afterDrive(wheel, truck, game) {
    if (locked) {
      // No engine drive; the sliding tire only resists, and keeps 15% of its side grip.
      wheel.force = clamp(wheel.drag, -wheel.limit, wheel.limit);
      wheel.spin = 0;
      wheel.gripScale = 0.15;
      return;
    }
    if (truck.throttle <= 0 || truck.gearRatio === 0) return;
    const set = game.settings;
    const direction = Math.sign(truck.gearRatio);
    const roadSpin = wheel.roadSpeed / truck.tireRadius;
    const free = !(set.handbrake && truck.handbrake) && wheel.brake === 0;

    if (set.directionalSpin && free && truck.manualGears) wheel.spin = reversalSpin(wheel, truck, game, direction, roadSpin);

    // Drive the tire cannot hold spins the rear wheels up for a moment.
    if (set.launchSpin && launch > 0 && !wheel.front) {
      const excess = Math.max(0, (wheel.drive + wheel.drag) * direction - wheel.limit);
      const before = Math.max(0, (wheel.previousSpin - roadSpin) * direction);
      const slip = Math.min((before + excess * truck.tireRadius / 80 * game.dt) * Math.exp(-5 * game.dt), 12 * launch * truck.throttle);
      wheel.spin = direction * Math.max(wheel.spin * direction, roadSpin * direction + slip);
    }
  },
};

/** The spin of a driven wheel while the truck still rolls against the chosen gear. */
function reversalSpin(wheel, truck, game, direction, roadSpin) {
  const set = game.settings;
  const slipping = set.continuousSpin && (wheel.previousSpin - roadSpin) * direction > 0.01;
  if (roadSpin * direction >= 0 && !slipping) return roadSpin;

  const driven = truck.rpm * TWO_PI / (truck.gearRatio * truck.transferRatio * 60) * truck.throttle;
  let spin = Math.max(roadSpin * direction, driven * direction);
  if (set.spinMomentum) spin = Math.max(spin, Math.max(0, wheel.previousSpin * direction) * Math.exp(-2 * game.dt));
  if (set.sustainedSpin) {
    // Strongest against the chosen direction, gone by 5 mph in it.
    const fade = clamp(1 - Math.max(0, truck.forwardSpeed * direction) / (0.5 * TEN_MPH), 0, 1);
    spin = Math.max(spin, 4000 * TWO_PI / (Math.abs(truck.gearRatio) * truck.transferRatio * 60) * truck.throttle * fade);
  }
  return direction * spin;
}
