/*
  32 Trucks: places for the trucks a track's own grid has no room for. The grid is copied behind itself, once for each
  eight trucks more, following the road back from the start; where there is no road behind it, straight back.
*/

/** Every place so far, and how much farther back than the grid's copies they have had to go. */
let placed = [], slack = 0;

/** The road `back` feet behind the first place: `{ x, z, heading }`. Past the last point known, straight on. */
function roadAt(trail, back) {
  let left = back;
  for (let i = 0; i + 1 < trail.length; i++) {
    const a = trail[i], b = trail[i + 1], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= length) {
      const u = length ? left / length : 0;
      const turn = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
      return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, heading: a.heading + turn * u };
    }
    left -= length;
  }
  const last = trail[trail.length - 1];
  return { x: last.x - Math.sin(last.heading) * left, z: last.z - Math.cos(last.heading) * left, heading: last.heading };
}

export default {
  startPlace(place, game) {
    const { grid } = place, first = grid[0];
    const sin = Math.sin(first.heading), cos = Math.cos(first.heading);
    // Each place of the track's own grid against the first: how far behind it, and how far to its right.
    const behind = (p) => -(p.x - first.x) * sin - (p.z - first.z) * cos;
    const aside = (p) => (p.x - first.x) * cos - (p.z - first.z) * sin;
    const rows = grid.map(behind), length = Math.max(...rows) - Math.min(...rows) + game.settings.gap;

    const copy = Math.floor(place.index / grid.length), own = grid[place.index % grid.length];
    const trail = place.trail.length ? place.trail : [first];
    // The first place need not be in the middle of the road: every copy keeps to the same side.
    const offset = (first.x - trail[0].x) * Math.cos(trail[0].heading) - (first.z - trail[0].z) * Math.sin(trail[0].heading);
    const right = offset + aside(own), back = Math.max(0, behind(own) + copy * length);
    if (place.index === grid.length) { placed = grid.map(({ x, z }) => ({ x, z })); slack = 0; }
    // As far from every other as the grid's own are, 18 feet at most: on the inside of a corner the copies bunch up.
    let apart = 18;
    grid.forEach((a, i) => grid.slice(0, i).forEach((b) => { apart = Math.min(apart, Math.hypot(a.x - b.x, a.z - b.z)); }));
    for (let tries = 0; tries < 100; tries++) {
      const road = roadAt(trail, back + slack);
      place.x = road.x + Math.cos(road.heading) * right;
      place.z = road.z - Math.sin(road.heading) * right;
      place.heading = road.heading + (own.heading - first.heading);
      if (placed.every((p) => Math.hypot(p.x - place.x, p.z - place.z) >= apart - 0.01)) break;
      slack += 4;
    }
    placed.push({ x: place.x, z: place.z });
  },
};
