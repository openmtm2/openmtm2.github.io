# Extensions: racing modes and mutators in a POD

Status: draft open specification, 2026-12-30
Applies to: OpenMTM2 Web and OpenMetalCrush, and any engine or tool that wants to read or write them
Maintained by: the OpenMTM2 project

**OpenMTM2 Web and OpenMetalCrush load extensions from version 0.9.0.** They run mutators in single races; modes and online rooms are still to come. The format is a draft, so that authors can comment on it. Each part of the API below says whether it has been tried. Three examples have been run and measured (section 9).

New to extensions? Start with the [tutorial](/extensions/making-extensions.html).

This is an open specification. Anyone may implement it, in any engine or tool, without asking and without a fee.

## 1. Summary

An extension adds something to the game without a new version of the game. There are two kinds:

- A **mode** is a way to play, such as Hockey or Tag. A race has one.
- A **mutator** changes a race or a mode, such as a handbrake or different grip. A race can have several.

An extension is a folder in an ordinary POD, with two files that matter: `EXT.JSON` says what it is and what the player can set, and `MAIN.JS` holds its code. The same POD works in OpenMTM2 Web and in OpenMetalCrush. The code runs in a closed box: it can move trucks and change physics, but cannot reach files, the network or the player's computer.

## 2. Conventions

- **MUST**, **SHOULD** and **MAY** are used as in RFC 2119.
- A **host** is a game that runs extensions.
- Distances are in feet, speeds in feet a second, angles in radians, spins in radians a second, forces in pounds and times in seconds.
- Paths are POD entry names, case-insensitive. Text files are UTF-8, without a byte order mark.

## 3. The files

```text
EXT\MTMDRIVE\EXT.JSON     the manifest; required
EXT\MTMDRIVE\MAIN.JS      the code; may be left out when "rules" says it all
EXT\MTMDRIVE\LANG.JSON    translations; optional
EXT\MTMDRIVE\README.TXT   for people; optional
EXT\MTMDRIVE\*.WAV        its sounds, when the manifest names them; optional
```

- The folder's name is 1 to 8 letters or digits. A POD1 entry name has 32 bytes, so longer names do not fit. The folder's name is not the extension's id.
- A POD MAY hold several extensions, and MAY hold tracks and trucks too.
- Monster Truck Madness 2 and Community Patch 3 and 4 never look in `EXT\`, so the POD does them no harm.
- A host MUST NOT read an extension's files from another POD. The files come from the archive that holds `EXT.JSON`.

`LANG.JSON` maps a language to its texts, by the English text: `{ "es": { "Handbrake": "Freno de mano" } }`.

## 4. The manifest, `EXT.JSON`

### 4.1 Every extension

| Key | Needed | What it is |
|---|---|---|
| `format` | yes | `1` |
| `api` | yes | The API version the code is written for: `1` |
| `id` | yes | 1 to 24 of `a` to `z`, `0` to `9` and `-`. Never change it: settings are stored under it, and online rooms compare it |
| `name` | yes | The title in the Extension Manager, up to 40 characters |
| `version` | yes | Three numbers, `1.0.0`. Raise it with every release |
| `author` | yes | Up to 60 characters |
| `description` | yes | One or two sentences |
| `kind` | yes | `"mode"` or `"mutator"` |
| `games` | should | The game versions it works in (4.2) |
| `physics` | no | The physics models it works under: `mtm1`, `mtm2`, `omtm2`, `cp4`, `evo1`, `evo2`, `cpr`. Left out: all. In a race under another model it does nothing |
| `affects` | no | The trucks its truck and wheel hooks are called for: `"player"`, `"computers"` or `"all"` (the default) |
| `conflicts` | no | Ids of extensions it cannot run beside |
| `maxTrucks` | no | The most trucks a race may have with it, a whole number held to 8 to 32. Left out: 8. More than 8 needs `startPlace` (5.6) |
| `rules` | no | Physics numbers to change (4.4) |
| `sounds` | no | Its sounds, at most 8: `{ "blower": "BLOWER.WAV" }`. A name is 1 to 16 of `a` to `z`, `0` to `9` and `-`, starting with a letter. The file is a WAV in the extension's own folder, at most 2 MB, with a name of 1 to 8 letters, digits, `_` or `-`. The code plays them by name (5.4) |
| `settings` | no | What the player can set (4.3) |

A host MUST ignore keys it does not know. It MUST refuse a higher `format` or `api` than it knows, and say so.

The ids of the built-in modes are taken: `hockey`, `soccer`, `tag`, `cops-robbers`, `race-rumble`, `combat`, `deathmatch`, `freestyle`, `time-attack` and `tiny`; so is `loose-wheels`.

### 4.2 Which versions it works in

```json
"games": {
  "openmtm2": { "min": "1.2.0" },
  "openmetalcrush": { "min": "1.2.0", "max": "1.9.0" }
}
```

The version numbers here are only an example. `min` and `max` are included, and either can be left out. When `games` names some games but not this one, the extension does not work in this one. Without `games` the Extension Manager says that the author gave no versions, and lets the player try.

### 4.3 Settings

`settings` is a list. Each becomes a row in the Extension Manager, except a mode's length, and its value reaches the code as `game.settings.<key>`.

| Key | For | What it is |
|---|---|---|
| `key` | all | Letters and digits, starting with a letter |
| `label` | all | The text of the row |
| `type` | all | `"boolean"`, `"number"` or `"select"` |
| `default` | all | The value until the player picks one |
| `min`, `max` | number | The range, both included; required |
| `step` | number | The smallest change; whole numbers without it |
| `suffix` | number | A unit after the box, such as `"minutes"` |
| `options` | select | A list of `{ "value": "...", "label": "..." }` |
| `enabledBy` | boolean | The key of another boolean that must be on |
| `perTruck` | all | `true` lets the player give each truck a value of its own. `false` without it |

**`enabledBy` works through a chain.** If A needs B and B needs C, then with C off both A and B reach the code as `false`. The host works this out, so the code only tests its own setting. The player's own choices are kept and come back when C is on again.

**Settings for each truck.** With `perTruck` the Extension Manager lets the player choose a truck, and keeps the values that differ under the extension's id and the truck's `.TRK` file. The code reads them from `truck.settings`, which has every setting: the truck's own value where it has one, the general one for the rest. `game.settings` always has the general ones. Code with any `perTruck` setting SHOULD read `truck.settings` wherever it has a truck.

**Leave the game's own choices to the game.** Laps, weather, difficulty, opponents and anything else the player sets on a game screen SHOULD NOT be settings here: with two places for one value, nobody knows which one counts. A mode's length (4.5) is set on the Races screen, and a host MUST NOT list it in the Extension Manager as well.

A host MUST bring a stored value back into range before the code sees it.

### 4.4 Physics numbers

*Draft: not tried yet.*

`rules` changes numbers of the MTM physics without any code:

| Key | Range | What it is |
|---|---|---|
| `airPitchControl` | 0 to 10 | Pitch from the pedals in the air, radians a second squared; 0 in the game |
| `airRotationDamping` | 0 to 5 | How fast rotation dies down in the air, against the game's 1 |
| `groundYawDamping` | 0 to 5 | The same for turning with a wheel on the ground |

They apply to every truck. When two extensions set the same one, the later in the player's list wins.

### 4.5 Modes

*Draft: not tried yet.*

A mode MAY add these:

| Key | What it is |
|---|---|
| `length` | `{ "setting": "minutes", "label": "Minutes" }`: the number setting shown as the length on the Races screen |
| `tracks` | The tracks it can be played on: `{ "types": ["circuit", "rally"], "checkpoints": true, "files": ["ROCKQRY.SIT"] }`. Every key given must match. Left out: every track |
| `keepsRace` | `true` to play on the track's own race, with its checkpoints, laps and ending |
| `minEntrants`, `maxEntrants` | How many trucks it needs and takes. A `maxEntrants` of 1 is driven alone |
| `weather` | A weather number it locks |
| `truckScale` | The trucks' size against their own, 0.25 to 1 |

## 5. The code, `MAIN.JS`

`MAIN.JS` is a JavaScript module (ECMAScript 2023) whose default export holds functions the host calls. All of them are optional.

```js
export default {
  beforeDrive(wheel, truck, game) {
    if (wheel.front) wheel.torqueScale = 0;   // rear wheel drive
  },
};
```

- It is one file. `import` is refused.
- Variables outside the functions keep their values for the race. Each race starts afresh.
- The objects given to a function are the host's, reused from call to call. Read them during the call and do not keep them.
- `Math.random` is started by the host. There is no `Date`, `performance`, timer, `fetch`, page or file: use `game.time`.

### 5.1 Wheel hooks

*Tried: MTM Drivetrain is made of these two. They exist under the MTM physics models only.*

The host calls them for each wheel in turn (front right, front left, rear right, rear left), every physics step.

1. `beforeDrive(wheel, truck, game)` comes before the wheel's engine and brake forces are worked out. It is called for every wheel, in the air too.
2. `afterDrive(wheel, truck, game)` comes once they are known, for a wheel on the ground only. It always follows `beforeDrive` of the same wheel.

**`wheel`**

| Name | In | Can be set | What it is |
|---|---|---|---|
| `index`, `front` | both | | 0 to 3; `true` for 0 and 1 |
| `onGround` | both | | Whether the tire touches something |
| `roadSpeed` | both | | Speed over the ground along the wheel's heading; negative backwards. 0 in the air |
| `previousSpin` | both | | The wheel's spin after the last step |
| `brake` | both | in `beforeDrive` | The brake on this wheel, 0 to 1 |
| `torqueRpm` | both | in `beforeDrive` | The engine speed its torque is read at. No effect in the air |
| `torqueScale` | both | in `beforeDrive` | A factor on that torque, 1 as given. No effect in the air |
| `drive`, `drag` | `afterDrive` | | The engine's and the brake's force, before the tire's limit |
| `limit` | `afterDrive` | | The most the tire can hold along its heading |
| `force` | `afterDrive` | yes | The force that moves the truck: `drive + drag` held to `limit` |
| `spin` | `afterDrive` | yes | The wheel's spin, for how it looks and for `previousSpin` |
| `gripScale` | `afterDrive` | yes | A factor on the grip left for cornering, 1 as given |

`limit` is a guide: the host does not hold a changed `force` to it.

**`truck`**

| Name | What it is |
|---|---|
| `speed`, `forwardSpeed` | Total speed, and speed along the truck; negative backwards |
| `throttle` | 0 to 1 |
| `handbrake` | Whether its driver holds the handbrake key |
| `manualGears` | Whether its driver shifts by hand |
| `gearRatio` | The gear's ratio: negative in reverse, 0 in neutral and park |
| `transferRatio` | The Garage's gearing |
| `rpm` | The engine's speed |
| `tireRadius` | In feet |

**`game`**: `game.settings` (4.3) and `game.dt`, the length of the step. The step is not always the same length, so anything that builds up or fades MUST use `game.dt`.

### 5.2 A truck's setup and its driveline

*Tried: Simulation Drivetrain is made of these two. They exist under the MTM and 4x4 Evolution physics models, not under CART Precision Racing's.*

**`setupTruck(truck, game)`** is called once for each truck, before the race. The code can set:

| Name | What it is |
|---|---|
| `weight` | In pounds, 1,000 to 60,000. The truck's inertia, springs and dampers change in proportion |
| `springScale`, `damperScale` | Factors on the springs and dampers, 0.1 to 10; 1 as given. One number, or `[front, rear]` |
| `gears` | Forward gears, 1 to 10. More than three need a `driveline`. A 4x4 Evolution truck under its own physics keeps its own |

It can read `springs` and `dampers`, the truck's own as `[front, rear]`, in pounds per foot and pound seconds per foot.

**`driveline(truck, game)`** is called once for each physics step, in the place of the game's gearbox, engine, brakes and tire forces. Springs, ground contact, air drag and the rest stay the game's. A truck has one driveline: the first extension's that has one. `beforeDrive` and `afterDrive` are not called for that truck.

| `truck` | Can be set | What it is |
|---|---|---|
| `speed`, `forwardSpeed`, `throttle`, `handbrake`, `manualGears`, `tireRadius` | | As in 5.1 |
| `brakeFront`, `brakeRear` | | The brakes, 0 to 1 |
| `shift` | | The driver's shift in this step: 1, -1 or 0 |
| `shiftInAuto` | | Whether that counts with automatic gears too |
| `weight`, `mass`, `yawInertia` | | Pounds, slugs, slug square feet |
| `transfer` | yes | 4x4 Evolution's transfer case: `"2wd"`, `"4high"` or `"4low"`, as the driver's Drive Mode key leaves it. Of use with `truck.evo` only |
| `gear` | yes | -2 park, -1 reverse, 0 neutral, then 1 and up |
| `rpm` | yes | The engine's speed, for the gauges and the sound |
| `pitchMoment` | yes | The driveline's own moment on the body, pound feet. Negative lifts the nose. 0 as given |
| `driving` | yes | `true` keeps a truck that hardly moves from being put to rest. `false` as given |
| `wheels` | | The four wheels, in the order of 5.1 |

| `truck.wheels[i]` | Can be set | What it is |
|---|---|---|
| `index`, `front`, `onGround` | | As in 5.1 |
| `grip` | | The most force the tire can hold, in any direction. 0 in the air |
| `roadSpeed`, `sideSpeed` | | Speed over the ground along the wheel's heading and across it, as they would be at the end of the step without tire forces |
| `steerCos`, `steerSin` | | The wheel's heading against the truck's |
| `x`, `z` | | The hub's place: to the truck's side, and forward |
| `spin` | yes | |
| `force`, `sideForce` | yes | The forces on the truck along the wheel's heading and across it. 0 as given |

If `driveline` fails, the truck coasts for that step and the game's own driveline takes the next one.

**`truck.evo`** holds the figures of a 4x4 Evolution truck under its own physics, from its .TRK, with the parts and Garage settings its driver chose. Every function of 5.1 to 5.4 has it. It is `null` for any other truck, and for a 4x4 Evolution truck under the MTM models. It MUST NOT be changed.

| `truck.evo` | What it is |
|---|---|
| `game` | 1 or 2, the game the truck is from |
| `torque`, `power` | The engine's torque at 0, 500, 1,000... rpm, in pound feet, and its rated horsepower, `null` when the file gives none |
| `redline`, `upshiftRpm`, `downshiftRpm` | In rpm |
| `gears`, `reverse` | The ratios of the forward gears, and of reverse, which is negative |
| `finalDrive`, `lowRange` | The final ratio, and what 4WD Low multiplies it by |
| `driveType` | 0 two-wheel drive, 1 four-wheel drive, 2 four-wheel drive that sends more to the axle with grip |
| `torqueShare`, `diffType`, `diffBias` | `[front, rear]`: the share of the torque, the kind of differential (0 is open) and its bias |
| `brakeForce`, `brakeFront` | The strength of the brakes, and the front ones' share, 0 to 1 |
| `axleWeight`, `frontWeight` | An axle's weight in pounds, and the front wheels' share of the truck's weight, 0 to 1 |
| `springs` | The file's own springs, `[front, rear]`; `null` when the driver set the suspension in the Garage |

### 5.3 What every truck function is told

*Tried.* The functions of 5.1, 5.2, 5.4 and 5.8 also have:

| Name | What it is |
|---|---|
| `truck.index` | Its place among the race's trucks |
| `truck.settings` | The settings for this truck (4.3) |
| `truck.file` | Its .TRK file, in capitals |
| `truck.vehicle` | `"mtm"` a monster truck, `"evo"` a 4x4 Evolution one, `"cpr"` a CART car |
| `truck.data` | An object of the code's own for each truck, kept for the race. This is where a value that goes on from step to step belongs |
| `truck.action` | Whether its driver holds the Extension Action key (E at first). What it does is the extension's to say |

### 5.4 Sounds and effects

*Tried: Simulation Drivetrain's diesel, supercharger, nitrous, flames and smoke are made of this.*

**`effects(truck, game)`** is called for each truck once for each picture or so, after the physics steps it covers. `game.dt` is the time since the last call. It works under every physics model. Nothing it sets on the truck changes the race. How often it is called depends on the computer, so code MUST NOT carry a value from it to a function that drives the truck, through `truck.data` or otherwise.

| `truck` | What it is |
|---|---|
| `speed`, `forwardSpeed`, `throttle`, `handbrake`, `brakeFront`, `brakeRear`, `gear`, `rpm`, `tireRadius` | As in 5.2 |
| `hit` | The hardest hit on the hull since the last call, in pounds of force; 0 without one |
| `carried` | Whether the helicopter has the truck |
| `hull` | How far the hull reaches from the truck's middle: `back` (negative), `front`, `side`, `top`, `bottom` |
| `wheels[i]` | `index`, `front`, `onGround`, `x`, `z`, `spin`, and `slide`: how hard the tire is pushed sideways, 0 to 1. It squeals from 0.975 |

What it can do:

| | |
|---|---|
| `truck.engineVolume = 0.5` | How loud the game's own engine is, 0 to 2. 1 at each call. 0 leaves room for the extension's own |
| `truck.sound(name, volume = 1, rate = 1)` | Keep a sound going in a loop. It stops when a call does not ask for it. Volume 0 to 2, rate 0.05 to 8 |
| `truck.play(name, volume = 1, rate = 1)` | Play a sound once |
| `truck.puff({ ... })` | Throw a puff of smoke, dust or fire, at most 48 a call |

A puff has `x`, `y`, `z` (its place) and `vx`, `vy`, `vz` (its speed over the ground), all along the truck's own side, up and forward; `color`, three numbers where 1 is white and more than 1 glows; `size`, its radius, and `grow`, the feet it gains in its life; `life` in seconds; `opacity`, 0 to 1; `rise`, how fast it climbs; and `drag`, how fast the air stops it. The player only sees puffs with Rich particles on.

The player's own truck is heard from inside. Other trucks are heard from where they are. Instant replays do not have these sounds and puffs.

### 5.5 Collisions between trucks

*Tried: Simulation Drivetrain's crashes are made of this. They are measured in both games, not yet played.*

With a **`contact(hit, game)`** in a race, two trucks that meet are treated as bodies with weights: what one loses in momentum, the other gains. Without it they push each other as in the game, where weight counts for little. It is called for each point where they touch, if either is a truck the extension affects.

| `hit` | Can be set | What it is |
|---|---|---|
| `kind` | | `"hull"`, `"wheels"` (tire against tire) or `"wheelOnHull"` |
| `speed`, `depth` | | How fast they close in at that point, and how far one is in the other |
| `trucks` | | The two trucks: `index`, `data`, `settings`, `vehicle`, `speed`, `action` |
| `trucks[i].weight` | yes | In pounds, 1,000 to 60,000. The truck's own as given |
| `bounce` | yes | How much of the closing speed they part with again, 0 to 1. 0 as given |
| `strength` | yes | How much of the hit there is, 0 to 1. 1 as given |
| `push` | yes | How much of `depth` they are moved apart at once, 0 to 1. 1 as given |

With `strength` and `push` at 0 the trucks pass through each other. Crashes against the ground and objects stay the game's. If the function fails, the next step has the game's own crash.

### 5.6 More trucks

*Tried: 32 Trucks is made of this.*

An extension with a `maxTrucks` above 8 makes room for more trucks in a race that starts from a grid. A track has at most eight places, so the host calls **`startPlace(place, game)`** once for each place past them, in order, before the race.

| `place` | Can be set | What it is |
|---|---|---|
| `index` | | The place's number, from the length of `grid` on |
| `x`, `z`, `heading` | yes | Where the truck stands. The place before it, as given |
| `grid` | | The places there are without the extension, each `{ x, z, heading }` |
| `trail` | | The course behind the first place, nearest first: at most 64 points, 16 feet apart, each `{ x, z, heading }` with the heading trucks race in. Empty where the grid is not on the course |

The host finds the ground there, so the code gives no height. It is not used on drag strips or in Parallel races, where each truck has a lane. With several such extensions on, the first counts. If the function fails, the race starts with the places it has and says why.

A computer truck on one of these places starts to follow the course at the point of `trail` it stands by, not at whatever part of the course is nearest. A place far from the trail SHOULD be avoided.

### 5.7 The rest of the API

*Draft: not tried yet. Names may change.*

| Function | When |
|---|---|
| `start(game)` | Once, with the trucks on the grid |
| `tick(game)` | Every step, once the race has started |
| `beforeTruckStep(truck, game)` | Before a truck's physics step |
| `drive(truck, game)` | To drive a computer truck; return `false` to leave it to the game |
| `held(truck, game)` | Return `true` to hold a truck still |
| `touch(a, b, game)` | Two trucks met |
| `finish(game)` | The race ends |
| `view(game)` | What to show: score rows, messages, name colours, map points, the arrow and the finder's target, as plain data |
| `netState(game)`, `applyNet(state, game)` | The mode's state, from the room owner to the others |

`game` will also have `time`, `trucks`, `random` and `end()`. A truck will also have its position, heading, controls and score, and functions to push it, place it and call the helicopter.

`touch` only tells that two trucks met; `contact` (5.5) changes what happens. Cameras, shaders, new models and menus are not part of API 1.

### 5.8 Drawing on the screen

*Tried: Simulation Drivetrain's wheel torque readout is made of this.*

**`hud(screen, truck, game)`** is called for the player's truck once for each picture or so, after `effects`. `truck` has what it has in `effects` to read (5.4), but no sounds or puffs. Everything is drawn anew at each call: what a call leaves out is gone. As with `effects`, code MUST NOT carry a value from it to a function that drives the truck. The other way is fine: `driveline` can leave figures in `truck.data` for `hud` to show.

The screen is 480 high, whatever its real size, and as wide as its shape makes it. So everything is placed in a panel, which hangs from a side, a corner or the middle:

```js
hud(screen, truck) {
  const panel = screen.panel({ side: "right", level: "bottom", x: 10, y: 10, width: 120, height: 30 });
  panel.rect(0, 0, 120, 30, { color: [0, 0, 0], opacity: 0.6 });
  panel.text("SPEED", 6, 15);
  panel.text(Math.round(truck.speed * 0.6818), 114, 15, { align: "right" });
}
```

`side` is `"left"`, `"center"` or `"right"`, and `level` is `"top"`, `"middle"` or `"bottom"`. `x` and `y` are the panel's distance from there, towards the middle of the screen; from the center or the middle, they go right and down. In the panel, 0, 0 is its top left corner.

| | |
|---|---|
| `rect(x, y, width, height, look)` | A filled rectangle |
| `line(x1, y1, x2, y2, look)` | A line; `look.width` is 1 if left out |
| `circle(x, y, radius, look)` | A disc, or a ring when `look.width` is given |
| `text(text, x, y, look)` | A line of text, all letters of one width. `y` is the middle of its height. `look.align` is `"left"`, `"center"` or `"right"` of `x`, and `look.size` its height, 12 if left out |

`look` also has `color`, three numbers from 0 to 1, and `opacity`, 0 to 1. The last thing drawn is on top. Nothing is cut off at the panel's edge.

A call draws at most 96 shapes and texts, 512 letters in all, 64 in one text. What goes past that is left out. A text that is in `LANG.JSON` word for word is shown in the player's language, so keep words and numbers in texts of their own.

The host hides the drawing with the race's times (the Timing display key), while the camera flies free, and once the race is over. It is not shown in instant replays or in a VR headset.

## 6. What a host must do

### 6.1 The box

A host MUST give the code nothing but the language and this API, and MUST:

- limit its memory. OpenMTM2 and OpenMetalCrush allow 32 MB;
- stop a call that does not end, by counting work and not by the clock, so that a slow computer does not stop what a fast one allows;
- check every number it gets back. One that is not finite, or is beyond 1,000,000,000 either way, counts as an error;
- refuse code that exports a function of this API it does not run yet, and name the function, so that nothing is left out in silence.

After an error the host MUST turn the extension off for the rest of that race, put back the values of the call that failed, say which extension it was, and let the race go on. If the extension is the mode, the race ends.

### 6.2 Order

Mutators run in the player's order, each given what the one before it left. The mode comes first. With no extension on, a host's physics MUST be exactly what they were before it supported extensions.

### 6.3 Two copies of one id

The one in the archive mounted first is used, and the Extension Manager says that the other is hidden. An extension with a built-in mode's id is refused.

## 7. The fingerprint

Players in an online room must have the same extension. A version number does not prove that, so hosts compare a fingerprint, the SHA-256 of these bytes in order:

1. `EXT.JSON` with `default` taken out of every entry of `settings`, written by RFC 8785: keys sorted, no spaces;
2. one zero byte;
3. the bytes of `MAIN.JS`, or nothing if there is none.

It is written in lower case hexadecimal. Defaults are left out so that a player can export an extension with their own settings as its defaults and still meet the others online. `LANG.JSON`, `README.TXT` and the sounds do not count either: they do not change a race.

The fingerprint of the example in section 9 is:

```text
99aea97c05690f0442ecbaa8f06024212acf3fe3772112364018a9eaf38b313f
```

## 8. Online

*Draft: not tried yet.*

- The room owner's extensions and their settings apply to everyone.
- A player who lacks one, or has another fingerprint, is told which one and cannot race until they import it.
- Classic games and Community Patch 4 rooms never use imported extensions.

## 9. Example: MTM Drivetrain

This is [OpenMetalCrush pull request 45](https://github.com/juanputrerasm/OpenMetalCrush/pull/45) by Dmitri (och-dx) as an extension. It was the first test of this format. The pull request adds a handbrake that lets the truck slide, and seven choices for how the wheels spin on launches and changes of direction.

- [MTMDRIVE.POD](/proposals/examples/MTMDRIVE.POD), 5 KB
- [EXT.JSON](/proposals/examples/MTMDRIVE/EXT.JSON) and [MAIN.JS](/proposals/examples/MTMDRIVE/MAIN.JS), as they are in the POD

It names no `games`, so the Extension Manager lets the player try it in any version.

### 9.1 How it is made

The manifest limits it to the player's truck and to MTM physics:

```json
"kind": "mutator",
"affects": "player",
"physics": ["mtm1", "mtm2", "omtm2", "cp4"],
```

The handbrake works apart from the other choices, so there are two main switches. The rest hang from the second one:

```json
{ "key": "handbrake", "label": "Handbrake", "type": "boolean", "default": true },
{ "key": "enhancements", "label": "Drivetrain enhancements", "type": "boolean", "default": true },
{ "key": "launchTorque", "label": "Launch torque assist", "type": "boolean", "default": true, "enabledBy": "enhancements" },
```

In the pull request everything is off until the player turns it on. Here importing the extension is that choice, so everything starts on.

The handbrake, with the other choices left out:

```js
let locked = false;

export default {
  beforeDrive(wheel, truck, game) {
    locked = game.settings.handbrake && truck.handbrake && !wheel.front;
    if (locked) wheel.brake = 1;
  },
  afterDrive(wheel) {
    if (!locked) return;
    wheel.force = Math.max(-wheel.limit, Math.min(wheel.limit, wheel.drag));   // no engine drive
    wheel.spin = 0;
    wheel.gripScale = 0.15;                                                    // the rear slides
  },
};
```

### 9.2 What was tested

The extension was read from the POD and run in the sandbox, against a copy of the MTM2 physics with the two wheel hooks added. The pull request's own Rust code drove the same truck with the same controls over the same bumpy ground.

| Test | Result |
|---|---|
| Extension against pull request: all 128 combinations of the seven choices, with and without the handbrake, manual and automatic gears, steps of 1/60 and 1/100 s | 3,096 runs, 1,857,600 steps: the truck is the same to the last bit at every sample |
| Hooks present but no extension, against today's physics | 24 runs, the same to the last bit |
| Cost of the wheel hooks for 8 trucks, with a similar script, on an Apple silicon Mac | 0.02 ms a step in native code, 0.03 ms in WebAssembly under Node |
| The same script in native code and in WebAssembly | The same result |
| Scripts that never end, fill the memory, call themselves forever, throw an error, or use a runaway search pattern | All stopped, each within 35 ms |

This tested the format's files, its settings and the two wheel hooks on the MTM2 physics. It did not test the games themselves, online rooms, MTM1 or CP4 physics, or any part marked as a draft.

### 9.3 What it changed in this document

- `beforeDrive` is called for wheels in the air as well. A locked wheel slows the engine there too, and the first design missed that.
- `enabledBy` works through a chain. Three of the choices depend on one that depends on another.
- A host needs a hard limit on a WebAssembly module's own memory. Without one, the script that fills memory took 17 seconds to stop.

### 9.4 Simulation Drivetrain

This is [OpenMetalCrush pull request 58](https://github.com/juanputrerasm/OpenMetalCrush/pull/58) by Dmitri (och-dx) as an extension. It replaces the drive of the player's truck with an engine, a torque converter, a gearbox, three differentials, brakes and tires that work from forces and momentum. The first version of the API could not do that, so it brought `setupTruck`, `driveline`, `truck.data` and `truck.action`.

- [SIMDRIVE.POD](/proposals/examples/SIMDRIVE.POD), 1.4 MB, nearly all of it sounds
- [EXT.JSON](/proposals/examples/SIMDRIVE/EXT.JSON) and [MAIN.JS](/proposals/examples/SIMDRIVE/MAIN.JS)

The pull request's own Rust code and the extension drove the same truck through the pull request's test runs: 30 seconds flat out with automatic gears, the same with manual gears and two changes of direction, and four handbrake holds. Every figure printed was the same (speed to 0.1 mph, engine speed to 0.1 rpm). A step takes 0.2 ms on an Apple silicon Mac, against 0.01 ms in native code, so it is for the player's truck only.

The first version of the extension left out the pull request's sounds, exhaust smoke and flames, tunes for each truck and collisions by weight. They brought `sounds`, `effects`, `perTruck` and `contact`, and are in it now. The sounds are the pull request's recordings. The collisions follow the same idea with the hosts' own contact code, and were not compared with the pull request's figures.

The last things to come were the drive the pull request gives 4x4 Evolution trucks under their own physics, and its wheel readout. They brought `truck.evo`, `truck.file`, `truck.transfer` and `hud`. The pull request's code and the extension drove the same made-up truck for 12 seconds, in 4WD High and Low, with both kinds of four-wheel drive. From a standstill the speeds were the same to 0.01 feet a second and the engine speeds to 1 rpm. They differ a little in a turn, and by up to 2 feet a second while the brakes lock the wheels, as the two hosts' other physics are not quite the same.

It still leaves out the independent suspension the pull request gives two 4x4 Evolution cars. Tires keep the truck's own size.

### 9.5 32 Trucks

It gives a race up to 32 trucks. The grid is copied behind itself along the road, once for each eight trucks.

- [TRUCKS32.POD](/proposals/examples/TRUCKS32.POD), 4 KB
- [EXT.JSON](/proposals/examples/TRUCKS32/EXT.JSON) and [MAIN.JS](/proposals/examples/TRUCKS32/MAIN.JS)

## 10. Checklist for authors

1. Pick an id nobody else uses, and keep it.
2. Set `affects` and `physics` as narrowly as the extension needs.
3. Use `game.dt` for everything that changes over time.
4. Pack `EXT\<folder>\` into a POD with JSPod or KPod.
5. Raise `version` with every release, however small.

## 11. Open questions

- Should a mutator be able to change the MTM physics numbers for some trucks only?
- Do 4x4 Evolution and CART Precision Racing physics need wheel hooks of their own?
- Should a later API let an extension add models from its POD?

Comments are welcome on the [MTM2.com forum](https://forum.mtm2.com/).
