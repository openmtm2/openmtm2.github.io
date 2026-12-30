# Make an extension for OpenMTM2 Web and OpenMetalCrush

In this tutorial you build **Turbo Boost**: hold a key for more power until the tank is empty. You start with an extension of three lines and add settings, a tank, a gauge and flames. The same file works in both games.

You need:

- OpenMTM2 Web or OpenMetalCrush, version 0.9.0 or later. It is not released yet.
- A text editor.
- [JSPod](https://juanputrerasm.github.io/JSPod/), in your browser, or [KPod](https://github.com/juanputrerasm/KPod) on Windows, to make the POD.
- A little JavaScript helps. The steps explain what each part does.

The finished extension: [TURBO.POD](/proposals/examples/TURBO.POD), with its [EXT.JSON](/proposals/examples/TURBO/EXT.JSON), [MAIN.JS](/proposals/examples/TURBO/MAIN.JS) and [LANG.JSON](/proposals/examples/TURBO/LANG.JSON). Every function and limit is in the [specification](/proposals/extension-format).

## 1. The two files

An extension is a folder inside a POD, in `EXT`:

```text
EXT\TURBO\EXT.JSON     what it is called and what can be set
EXT\TURBO\MAIN.JS      the code
```

Make a folder `EXT` on your computer, and a folder `TURBO` in it. A folder's name has at most 8 letters and digits.

Save this as `EXT.JSON`:

```json
{
  "format": 1,
  "api": 1,
  "id": "turbo-boost",
  "name": "Turbo Boost",
  "version": "1.0.0",
  "author": "Your name",
  "description": "More power for your truck.",
  "kind": "mutator",
  "affects": "player",
  "physics": ["mtm1", "mtm2", "omtm2", "cp4"]
}
```

- `id` tells your extension from all others. Use small letters, digits and hyphens, and **never change it** once people have it: their settings are kept under it. For your own extension, pick an id of your own.
- `kind` is `mutator`: it changes a race. The games cannot run the other kind, `mode`, yet.
- `affects` says which trucks it is for: `player`, `computers` or `all`.
- `physics` lists the physics models it works under. The code below changes a wheel's torque, which works under the monster truck models only.

Save this as `MAIN.JS`:

```js
export default {
  beforeDrive(wheel, truck, game) {
    wheel.torqueScale *= 1.6;
  },
};
```

The game calls `beforeDrive` for each wheel, many times a second, before it works out the engine's force. `torqueScale` is a factor on that force, so this gives 60% more.

## 2. Put it in a POD and try it

1. In JSPod, choose **File > New Archive** and use **Add Folder** to add your `EXT` folder. Check that the files are listed as `EXT\TURBO\EXT.JSON` and `EXT\TURBO\MAIN.JS`.
2. Save it as `TURBO.POD`.
3. In the game, open **Options**, then **Extensions**, and choose **Import...** Pick `TURBO.POD`.
4. Start a single race. Your truck pulls away harder than before.

After each change, save the POD again and import it again. The game asks whether to replace the one it has. You cannot import during a race.

If something is wrong, the game tells you:

- **A mistake in `EXT.JSON`** shows on the extension's page as "Cannot be used", with the key that is wrong.
- **A mistake in `MAIN.JS`** shows as a message in the race, with the line. The extension is then off for the rest of that race, and the race goes on.

## 3. Use a key

The games have a key for extensions, **Extension Action**. It is E until the player changes it. `truck.action` is `true` while it is held:

```js
export default {
  beforeDrive(wheel, truck, game) {
    if (truck.action) wheel.torqueScale *= 1.6;
  },
};
```

## 4. Give the player settings

Add a list called `settings` to `EXT.JSON`. Mind the comma after the line before it:

```text
  "physics": ["mtm1", "mtm2", "omtm2", "cp4"],
  "settings": [
    { "key": "strength", "label": "Extra power", "type": "number", "min": 10, "max": 200, "step": 10, "default": 60, "suffix": "%" },
    { "key": "seconds", "label": "A full tank lasts", "type": "number", "min": 1, "max": 20, "default": 5, "suffix": "seconds" },
    { "key": "gauge", "label": "Show the tank", "type": "boolean", "default": true }
  ]
```

Each one becomes a row on the extension's page. The code reads it by its key, such as `game.settings.strength`. A setting can be a `number`, a `boolean` (on or off) or a `select` (a list to choose from).

## 5. Remember things: the tank

The tank empties while the turbo is on and fills up again afterwards. Two things make that work:

- **`truck.data`** is an object of your own for each truck. What you put in it stays until the race ends.
- **`game.dt`** is the time since the last step, in seconds. Steps are not always equally long, so anything that grows or shrinks must use it. Taking `game.dt` away each step empties a 5 second tank in 5 seconds on every computer.

```js
const REFILL = 4;   // an empty tank takes this many times longer to fill than to use

export default {
  beforeDrive(wheel, truck, game) {
    const { strength, seconds } = game.settings;
    const own = truck.data;
    if (own.left === undefined) {
      own.left = seconds;
      own.ready = true;
    }

    if (wheel.index === 0) {
      if (!truck.action) own.ready = true;        // an empty tank needs the key let go first
      own.on = own.ready && truck.action && truck.throttle > 0;
      own.left += own.on ? -game.dt : game.dt / REFILL;
      if (own.left <= 0) own.ready = false;
      own.left = Math.max(0, Math.min(seconds, own.left));
    }

    if (own.on) wheel.torqueScale *= 1 + strength / 100;
  },
};
```

`beforeDrive` runs four times in each step, once for each wheel. The tank belongs to the truck, so it is counted for wheel 0 only. Without that it would empty four times too fast.

## 6. Draw a gauge

`hud` draws on the race screen. Add it inside `export default`, after `beforeDrive`:

```text
  hud(screen, truck, game) {
    if (!game.settings.gauge) return;
    const full = (truck.data.left ?? game.settings.seconds) / game.settings.seconds;
    const panel = screen.panel({ side: "center", level: "bottom", y: 12, width: 120, height: 26 });
    panel.rect(0, 0, 120, 26, { color: [0, 0, 0], opacity: 0.6 });
    panel.text("TURBO", 60, 8, { align: "center" });
    panel.rect(6, 17, 108 * full, 4, { color: truck.data.on ? [1, 0.5, 0] : [0.3, 0.8, 1] });
  },
```

- The screen is always 480 high for your code, whatever its real size.
- A panel hangs from a side, a corner or the middle of the screen. Inside it, 0, 0 is its top left corner.
- Colors are red, green and blue, from 0 to 1.
- Everything is drawn anew each time. What you leave out is gone.
- A panel has `rect`, `line`, `circle` and `text`.

## 7. Add flames

`effects` is for smoke, fire and sounds. Add it beside the others:

```text
  effects(truck) {
    if (!truck.data.on) return;
    for (const x of [-1.5, 1.5]) {
      truck.puff({ x, y: 0, z: truck.hull.back, vz: truck.forwardSpeed - 10, color: [4, 1.5, 0.3], size: 0.5, grow: 1, life: 0.2 });
    }
  },
```

`x`, `y` and `z` are feet to the side, up and forward from the truck's middle, and `truck.hull.back` is its rear end. A color above 1 glows. Puffs show with **Rich particles** on.

For a sound, put a WAV of at most 2 MB in your folder, name it in `EXT.JSON` with `"sounds": { "turbo": "TURBO.WAV" }`, and call `truck.sound("turbo")` in `effects` for as long as it should go on. `truck.play("turbo")` plays it once.

**Never let `effects` or `hud` change how the truck drives.** How often they run depends on the computer, so the truck would drive differently on each one. Let `beforeDrive` fill `truck.data`, and only read it here.

## 8. Translate it

The games are in English and Spanish. Save this as `LANG.JSON` beside the other two files. The left side is your English text, exactly as you wrote it:

```json
{
  "es": {
    "Extra power": "Potencia extra",
    "A full tank lasts": "Un depósito lleno dura",
    "Show the tank": "Mostrar el depósito"
  }
}
```

Texts drawn by `hud` are looked up here too. Keep numbers in a text of their own, so that the words can be found.

## 9. Share it

1. Try it with each physics model in your `physics` list, and with each setting at both ends.
2. Say which versions it works in, once you have tried them: `"games": { "openmtm2": { "min": "0.9.0" }, "openmetalcrush": { "min": "0.9.0" } }`.
3. Raise `version` with every release, however small.
4. Share the POD on the [MTM2.com forum](https://forum.mtm2.com/). It can hold tracks and trucks too.

## What else can it do?

| To do this | Use | Example |
|---|---|---|
| Change a wheel's engine or brake force | `beforeDrive` | Turbo Boost |
| Change a wheel's spin or side grip | `afterDrive` | [MTM Drivetrain](/proposals/examples/MTMDRIVE/MAIN.JS)'s handbrake |
| Set a truck's weight, springs and gears | `setupTruck` | [Simulation Drivetrain](/proposals/examples/SIMDRIVE/MAIN.JS) |
| Replace the whole drivetrain | `driveline` | Simulation Drivetrain |
| Decide what happens when trucks crash | `contact` | Simulation Drivetrain |
| Race more than 8 trucks | `maxTrucks` and `startPlace` | [32 Trucks](/proposals/examples/TRUCKS32/MAIN.JS) |
| Sounds, smoke and fire | `effects` | Turbo Boost, Simulation Drivetrain |
| Draw on the screen | `hud` | Turbo Boost |
| Let each truck have its own settings | `"perTruck": true` on a setting, and `truck.settings` | Simulation Drivetrain |

New racing modes, online rooms, new models and cameras are not possible yet.

## If it does not work

| What you see | Why |
|---|---|
| "holds no extension" on import | The files are not in `EXT\<folder>\` in the POD, or `EXT.JSON` has another name |
| "Cannot be used" | `EXT.JSON` is wrong: a missing comma, or a key out of its range. The page names it |
| "this version of the game cannot run ..." | The code has a function the games do not support yet, such as `tick` |
| It does nothing | It is disabled, the race uses a physics model that is not in `physics`, or it is not a single race |
| `Date`, `fetch` or `setTimeout` fail | They do not exist here. Count time with `game.dt` |
| `import` is refused | All the code goes in the one `MAIN.JS` |
| Something works too fast or too slow | It does not use `game.dt`, or it counts once for each wheel |
