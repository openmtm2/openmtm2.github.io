# Destructible trucks: the `.TR2` truck manifest (MTM2.2)

Status: draft open specification, 2026-12-20
Revised: 2026-12-20: parts are a visual change only, with no hit points or mass of the author's choosing (6.5, 6.6, 6.7); the open questions decided (13); the idea credited to LegendOfWii92 (2).
Revised: 2026-12-22: the direction of a hinge's angle corrected (6.2); it was described the wrong way round, and the example's values, which open outwards, are unchanged.
Revised: 2026-12-23: a truck may name its own engine sounds (4.4, 5.4); the suggested defaults for parts coming off and bending updated to what OpenMTM2 and OpenMetalCrush do (6.4, 6.5).
Revised: 2026-12-23: a truck may fly flags that wave (5.5); a draft, which OpenMTM2 and OpenMetalCrush draw in their development versions.
Applies to: Monster Truck Madness 2 trucks, for any engine or tool that reads or writes them (OpenMTM2, OpenMetalCrush, Community Patch 4, truck viewers, POD tools)
Maintained by: the OpenMTM2 project

This is an open specification. Anyone may implement it, in any engine or tool, without asking and without a fee. It is written so that an engine developer can implement it from this document alone; the background it relies on is summarised in section 4, with the analysis documents it comes from named there.

## 1. Summary

Today an MTM2 truck's body is one model. Crash damage dents it, but nothing ever comes off it except, in OpenMTM2's Combat, Deathmatch and Loose Wheels modes, the wheels and axles, which are separate models in every truck already. This proposal lets a truck's body be split into parts that can be knocked off:

- **A new file, `TRUCK\<name>.TR2`.** It is an MTM2.1 truck manifest in every respect but four: its first line is `MTM2.2 truckName`, it may name **destructible parts**, it may name its own **engine sounds**, and it may fly **flags**. MTM2, Community Patch 3 and 4, and OpenMTM2 before this proposal list only `.TRK` files, so they never see a `.TR2` truck and never load it wrongly.
- **The frame first.** The classic `truckModelBaseName` names the part that never comes off: the frame, chassis or cage. It is the first model the file names.
- **Then the parts.** Each destructible part is a block that starts with the new key `truckPartModelBaseName` and may carry a few optional keys of its own: where it sits, how it hangs, which damage zones reach it, and which lamps go with it.
- **A fibreglass body.** Parts are a visual change only. A truck that loses its hood or a door races on exactly as before, unlike one that loses a wheel. The file carries nothing that could change how a truck drives or how much it takes, so no author can give a truck an advantage with it.
- **Parts are modelled in place.** By default a part's BIN uses the frame's own axes and origin, so a body cut in two in a modelling tool works as it is. An offset moves a part, so one model can be used twice.
- **An engine of its own.** Five optional keys name the truck's engine loops and gear change sounds, which today are the same for every truck (5.4). They change what is heard, never how the truck drives. A `.TR2` may use them with or without parts.
- **Flags that wave.** A picture, a place and a size are all the author gives; the engine makes the cloth and moves it (5.5).

Trucks that use none of this are unchanged and keep loading everywhere as before.

## 2. Motivation

**Damage today.** MTM2's crash damage (`allowCrashDamage`, off by default) pushes the body's vertices near the hull point that was hit, a little more on every contact, and knocks nearby lamps askew. It never removes anything. OpenMTM2's Combat and Deathmatch modes and the Loose Wheels mutator added hit points and dismemberment, but only for what every truck already has as a separate model: the wheels, the axles, their bars, shocks and driveshafts.

**The experiment.** LegendOfWii92 split a truck's body into two BINs, the chassis and the hood, modified the game's code, and listed `truckModelBaseName` twice:

```text
MTM2 truckName
Bigfoot 14
truckModelBaseName
chassis.bin
truckModelBaseName
hood.bin
```

It showed that a body cut along its panel lines still draws as one truck when both pieces share the body's origin, and that a monster truck's fibreglass body can come apart around a frame that does not. It also shows why a new key and a new file are needed: every existing reader keeps one value per key, so a stock engine or tool reading that file takes one of the two names as the whole body and loses the other.

**Engine sounds.** Every MTM2 truck sounds the same: the game plays the same engine recordings for all of them, and a truck author who wants another engine can only replace the stock files, which changes every truck at once. A `.TR2` is read only by engines that know it, so it is the place to let a truck bring its own.

**Flags.** Real monster trucks fly flags from poles in the bed. A TRK can only hold a stiff one, as part of the body's model. Its cloth has to follow the truck's speed, turns and jumps to look right, which a model cannot say but an engine can work out for next to nothing.

## 3. Conventions

- **MUST**, **MUST NOT**, **SHOULD** and **MAY** are used as in RFC 2119.
- A **reader** is anything that loads a truck: a game engine, a viewer, an editor. An **MTM2.2 reader** implements this document. A **writer** is anything that saves one.
- **Body axes** are the truck's axes as the TRK uses them: x to the truck's right (the right tires' `static_bpos.x` is positive), y up, z forward (the front axle's `static_bpos.z` is positive). Distances in the manifest are in feet. BIN vertices are in 1/256 ft, as in every MTM2 model.
- A **zone** is one of the truck's 12 hull points, the TRK's `Scrape point 1` to `Scrape point 12`, numbered from 1 as the game numbers them (section 4.2).
- Paths are POD entry names, case-insensitive. `<name>` is the truck's file stem.
- Labels are case-sensitive, as in MTM2.1.

## 4. The format today

This section is the baseline MTM2.2 extends. It comes from the OpenMTM2 project's analysis of the retail MONSTER.EXE 2.00.42 (OpenMTM2 `docs/MONSTER_EXE_ANALYSIS.md`, sections 3, "Default trucks", 10 and 11b), from OpenMTM2's own extensions (`docs/EXTENSIONS.md`, Combat and Loose Wheels), and from the MTM2.1 manifest as the Beta Patch 0.41/0.42 truck-authoring instructions on mtm2.com describe it. The patch's developer published those instructions and an example truck, and no source code; the MTM2.1 description below is our reading of them and of the patched behaviour.

### 4.1 How trucks are found and built

- `CRace::init` (`0x417ad0`) builds the truck catalogue by listing **every `.TRK` entry** across the mounted PODs (at most 100). Nothing else is listed. OpenMTM2, OpenMetalCrush and the POD tools do the same.
- A TRK is label and value lines. The first line is the header (`MTM2 truckName`, or `MTM2.1 truckName` for the extended loading), the second the truck's display name.
- `truckModelBaseName` names the body: `MODELS\<base>.bin`, with its lower levels of detail `<base>0.bin`, `<base>1.bin`; a missing level reuses the next better one. The tires are `<tireModelBaseName>16l`, `16r` and their `10` and `08` levels; MTM2.1 adds the per-corner `16FL`, `16FR`, `16RL` and `16RR`. Then the axle model, the axle bars and shocks (ribbons), and the driveshafts.
- MTM2.1 adds `superiorAxlebarOffset` after the lights, a second set of axle bars.
- Every reader keeps **one value per label**. A label given twice is either the first or the last value, depending on the reader, never both.

### 4.2 Crash damage

- The 12 zones are the TRK's 12 scrape points. The collision response runs for each one in contact and calls the damage routine with the zone and the truck's last impact force.
- A zone's level is 0 for no force, 1 up to 10,000, 2 up to 30,000 and 3 above, and only rises.
- When a truck loads, each level of detail of the body gets, per zone, the list of its vertices within the zone's radius of the zone's point: 2 ft for zones 1 to 4, 1.5 ft for zones 5 to 12. Every damage call pushes those vertices along the zone's direction by an amount that grows with the level. Lamps near the zone's point move and turn too.
- Switching crash damage off, or a repair, puts every vertex back.
- Nothing in the retail game removes a part of the body.

### 4.3 Dismemberment in OpenMTM2

Combat, Deathmatch and Loose Wheels give every truck hit points: the whole truck (1000 at Normal toughness), the engine (300), the gearbox (300) and each wheel (250). A hit is measured by how much the truck's velocity changes, shared out by where it came from. A wheel whose pool is empty comes off on the next hit to its corner and is thrown as a loose object (a box of the tire's size, 12 slugs); a wreck tears an axle away with its wheels, bars, shocks and driveshaft. A repair (the Crash Damage key, credits, the pit crew) puts wheels back and takes the dents out. Lost wheels travel over the network and are kept in replays.

### 4.4 Engine sounds

The game's sounds are `SOUND\<name>.WAV`, each with an optional `SOUND\<name>.KLP` beside it that holds its loop points. A truck's engine is made of five of them, named in the program and not in the TRK:

| Sound | Stock file | When it plays |
|---|---|---|
| Idle loop | `STARTIDL` | Alone below 1000 rpm, fading out by 3000 rpm |
| Running loop | `M1-2-M2` | From 1000 rpm up, the louder of the two running loops off the throttle |
| Throttle loop | `ACCEL3B` | From 1000 rpm up, louder with the throttle and near the top of the revs |
| First to second gear | `2NDGEAR` | Once, at the change |
| Second to third gear | `3RDGEAR` | Once, at the change |

The three loops play all the time, each started at a random point, and every frame the game sets how loud and how fast each one plays (`0x41e030`):

- **Speed.** With `f` the revs divided by 3700, the rate is `1 + 0.5 (f - 1)`, or `1 / (1 + 0.5 (1/f - 1))` when `f` is below 1, held to 0.625 to 1.6, with a random wobble of up to 0.07. The running loop plays at that rate, the throttle loop at **0.65** of it, and the idle loop at its own speed whatever the revs.
- **Loudness** follows the revs and the throttle, as the table says. The recordings themselves are at about -12 dBFS RMS (idle), -5.6 (running) and -2.5 (throttle).

The TRK's `Wave File` names are not engine sounds: they are the three clips the announcer says the truck's name with.

## 5. The `.TR2` file

### 5.1 Where it is

A destructible truck is `TRUCK\<name>.TR2` in any mounted POD. An MTM2.2 reader MUST list `.TR2` entries alongside `.TRK` entries when it builds its truck catalogue.

A POD MAY hold both `TRUCK\<name>.TRK` and `TRUCK\<name>.TR2` with the same `<name>`: the `.TRK` is then a fallback for older games, usually the same truck with its body in one piece. An MTM2.2 reader MUST list only the `.TR2` of such a pair. An older reader lists only the `.TRK`, as it always has.

A truck's identity, wherever an engine stores or sends one (settings, replays, network games, results), is its file name with its extension: `BIGFT14.TR2` and `BIGFT14.TRK` are two trucks. A reader that finds a stored `.TR2` it cannot load MAY fall back to the `.TRK` of the same stem.

### 5.2 The header

The first non-blank line of a `.TR2` MUST begin with `MTM2.2` (in practice `MTM2.2 truckName`). A reader MUST refuse a `.TR2` with any other header, and MUST NOT read `MTM2.2` in a `.TRK` as anything but an MTM2.1 truck without parts: the extension, not the header, is what keeps older readers away (an older reader takes any header that begins with `MTM2` as its own).

`MTM2.2` turns on everything `MTM2.1` turns on: the four per-corner wheel models and `superiorAxlebarOffset` are read as an MTM2.1 reader reads them.

### 5.3 What is the same as MTM2.1

Everything not named in 5.4, 5.5 and section 6 is exactly MTM2.1: the display name on the second line, the tires, axle, textures, axle bar and driveshaft offsets, the four wheel anchors, the 12 scrape points, the instrument cluster, the wave files, the lights and `superiorAxlebarOffset`, with the same labels, values and order. Unknown labels are kept and ignored, as today.

### 5.4 Engine sounds

A `.TR2` MAY name any of the sounds of section 4.4 for its own truck:

| Label | Value | Default | Meaning |
|---|---|---|---|
| `engineIdleSound` | a sound's name | `startidl.wav` | The idle loop. |
| `engineRunSound` | a sound's name | `m1-2-m2.wav` | The running loop. |
| `engineThrottleSound` | a sound's name | `accel3b.wav` | The throttle loop. |
| `engineSecondGearSound` | a sound's name, or `none` | `2ndgear.wav` | The change from first to second gear. |
| `engineThirdGearSound` | a sound's name, or `none` | `3rdgear.wav` | The change from second to third gear. |

```text
engineIdleSound
v8idle.wav
engineRunSound
v8run.wav
engineThrottleSound
v8pull.wav
engineSecondGearSound
v8shift.wav
engineThirdGearSound
v8shift.wav
```

- **The file.** A name is that of a file in `SOUND\`, with no path; `.wav` MAY be left out. Its loop points come from the `.KLP` of the same stem, and without one a loop repeats the whole recording. A reader MUST play uncompressed PCM WAV files, 8 or 16 bits, at any sample rate from 11025 to 48000 Hz. An engine that also finds other formats by a sound's name (OpenMTM2: `.OGG` and `.MP3`) does so here too.
- **How it plays.** A named sound takes the stock one's place and nothing else changes: the same rates, loudness, echo, distance fade and place in the mix as section 4.4 or the engine's own rule gives the stock sound. The file carries no volume and no rev figures.
- **Each key stands alone.** A key that is missing, or whose file is missing or cannot be played, leaves that one sound stock; a reader SHOULD say which file it did not find. `none` makes that gear change silent. For the three loops `none` is not a name: the sound stays stock.
- **Where the keys go.** Anywhere after the frame's `truckModelBaseName` and its value (6.1), once each; if one is repeated the first counts. Inside a part's block (6.2) one ends the block, as any label that is not a `part` key does. A reader MUST take each of the five labels as ending a `Wave File` run, whose names go on until the next known label. A writer SHOULD put them right before `Instrument Cluster`, so a reader that does not know them passes over them as unknown labels and does not take them for announcer clips.
- **Only in a `.TR2`.** A reader MUST NOT act on these labels in a `.TRK`, for the reason given in 5.2.
- **Only sound.** They MUST NOT change the truck's engine, gears or revs. Everyone who has the truck hears its sounds from it, over the network and in replays; nothing more is sent or recorded. An engine MAY give the player a switch that keeps every truck on the stock sounds.

Horns, tires, suspension and crashes are not in this version.

### 5.5 Flags

*Draft (2026-12-23): OpenMTM2 and OpenMetalCrush draw these in their development versions; the keys may change until a release does.*

A `.TR2` MAY fly up to **4** flags. A reader MUST take the first 4 and ignore the rest. Each flag is a **block** that starts with `truckFlagTextureName`; the other keys MAY follow it in any order, and belong to it until the next `truckFlagTextureName` or the first label that is not a `flag` key. A `flag` key outside a block is ignored.

| Label | Value | Default | Meaning |
|---|---|---|---|
| `truckFlagTextureName` | a texture's name | required | The flag's picture. |
| `flagPos` | `x,y,z` ft | required | The flag's top corner at the pole, in body axes. |
| `flagPole` | `x,y,z` | `0,1,0` | The way the pole points, from its foot to its top, in body axes; its length does not matter. A pole that leans back has a negative z. |
| `flagSize` | `length,height` ft | `3,2` | How far the cloth reaches from the pole, and how far it runs down it. Each is held to 0.25 to 8 ft. |
| `flagPart` | a part's number | none | The part the flag is fixed to, counted from 0 in the order the file names them. Without it the flag is on the frame. |

```text
truckFlagTextureName
usflag.raw
flagPos
-3.100000,6.580845,-10.344647
flagPole
0.000000,0.965926,-0.258819
flagSize
4.750000,2.500000
flagPart
10
```

- **The picture** is found as any texture of the truck is, by its stem: `ART\<stem>.PNG` or `.TGA` where the engine reads them, and otherwise `ART\<stem>.RAW` with its `.ACT`. The usual rules for such files hold, so the picture is square whatever the flag's shape, and `flagSize` gives the shape back. The whole picture covers the flag once: its left edge at the pole, its top edge up. The other side of the cloth shows the same picture seen through it, so its left edge is at the pole there too.
- **Holes.** Where a PNG or TGA is less than half opaque there is no cloth, which makes a pennant or a torn edge. A `.RAW` flag is whole: its index 0 is a colour like any other.
- **The pole is not part of the flag.** It belongs in the frame's model or, better, in a part of its own (6.2) that `flagPart` names. The flag's edge runs from `flagPos` down the pole, against `flagPole`, by the flag's height, and stays on that line whatever the cloth does. A `flagPole` of no length is `0,1,0`.
- **With its part.** A flag fixed to a part hangs with it, its edge turned with the hinge, and goes with it when it comes off. An engine MAY stop drawing it then. A repair brings it back with the part. A `flagPart` that names no part leaves the flag on the frame.
- **How it moves** is the engine's own, but a flag SHOULD hang down when the truck stands still, stream out against the way its pole moves through the air, and swing with turns and jumps, all from the motion of the place it is fixed to. A flag turned over with its truck still falls downwards in the world. It SHOULD move the same at any frame rate and stand still while the race is paused.
- **What is enough.** A line of 8 points trailing from the pole, each kept at its distance from the one before it, pushed by gravity and by the air going past, carries the whole flag; a ripple that grows toward the free end and quickens with the speed does the rest, on a mesh of about 9 by 4 points. As the line droops the cloth gathers toward it, so no corner hangs farther below `flagPos` than the flag's diagonal, as with real cloth. A prototype of the motion alone moved 24 such flags in 0.03 ms a frame, against 1.3 ms for cloth of 12 by 8 points (JavaScript, one core of an Apple M5). Near the camera real cloth is worth that: OpenMTM2 and OpenMetalCrush fly a cloth of 13 by 7 points within 150 ft, and the line farther off.
- **Only a sight.** A flag has no mass, no collision and no damage of its own, and MUST NOT change how the truck drives. Nothing about it is sent over the network or kept in a replay: each machine moves its own, so two players may see it wave differently. An engine MAY let the cloth pass through the truck, and MAY leave far flags still or out of its shadows and reflections.
- **When something is missing.** A flag without its picture or its `flagPos` is left out and SHOULD be reported; the others stay.
- **Where the blocks go.** After the frame's `truckModelBaseName` and its value. A flag's label ends a part's block, as any label that is not a `part` key does. A reader MUST take the five labels as ending a `Wave File` run (5.4). A writer SHOULD put the flags after the last part and before `tireModelBaseName`. A reader that does not know them passes over them as unknown labels, and the truck shows its pole without a flag.
- **Only in a `.TR2`**, as the engine sounds are.

## 6. Parts

### 6.1 The frame

`truckModelBaseName` names the **frame**: the part of the body that never comes off (a chassis, a frame rail set, a roll cage, an engine block, or a whole shell with only a few panels cut out). It MUST be the first model the file names, on the line after the display name, as in every TRK. It keeps its classic meaning: `MODELS\<base>.bin` with its levels of detail `<base>0.bin` and `<base>1.bin`. It is dented by crash damage as a body is today, and it carries everything the classic manifest attaches to the body: the wheel anchors, the scrape points, the axle bars and driveshafts, the cockpit, and every lamp not given to a part (6.3).

The frame alone SHOULD look like a truck: what is under a part (an engine bay under the hood, a cab's inside behind a door) belongs in the frame's model.

### 6.2 A part

Each destructible part is a **block** that starts with:

```text
truckPartModelBaseName
<base>
```

`<base>` names the part's model exactly as `truckModelBaseName` names the frame's: `MODELS\<base>.bin`, with `<base>0.bin` and `<base>1.bin` as its lower levels of detail, a missing level reusing the next better one. A value that already ends in `.bin` is taken as the file name, as for the frame. The part's art is found and paletted as the frame's is.

The keys below MAY follow it. Each belongs to the block it is in, which ends at the next `truckPartModelBaseName` or at the first label that is not a `part` key. A `part` key outside a block is ignored.

| Label | Value | Default | Meaning |
|---|---|---|---|
| `partOffset` | `x,y,z` ft | `0,0,0` | Where the part's model origin sits, in body axes. With 0,0,0 the part's BIN is in the frame's own axes: modelled in place. |
| `partPivot` | `x,y,z` ft | the middle of the part's box | The point the part turns about when it hangs (`partHinge`) and its centre when it flies, in body axes, after the offset. |
| `partHinge` | `x,y,z,angle` | none | An axis in body axes and an angle in radians: before it comes off, a part with a hinge first hangs from it, turned by the angle about the axis through the pivot. The turn is the usual rotation matrix applied to body-axis coordinates: a positive angle about +x takes +y towards +z, about +y takes +z towards +x, and about +z takes +x towards +y. Body axes are left-handed (section 3), so on the truck a positive angle looks clockwise from the axis's tip looking back at the pivot. A hood hinged at its back edge opens with axis `1,0,0` and a negative angle. |
| `partZones` | zone numbers, comma separated | by distance (6.4) | Which of the 12 zones damage the part. |
| `partLights` | light numbers, comma separated | none | The lamps (`Light N`, numbered from 0 as in the manifest) that go with the part and come off with it. |

Vectors are three comma-separated numbers, as every TRK vector. Writers SHOULD write six decimals, as they do for the rest of the manifest.

A truck MAY name up to **16** parts. A reader MUST load the first 16 and ignore the rest; network games send a truck's lost parts as a 16-bit mask.

### 6.3 Where a part is

A part is drawn at its offset in the frame's axes, moved and turned with the frame, and dented with it. Three ways of placing parts follow from the keys, from the simplest:

1. **Modelled in place** (no `partOffset`): cut the body into pieces in a modelling tool without moving them, and export each piece as its own BIN. LegendOfWii92's chassis and hood work this way.
2. **Placed** (`partOffset`): a part modelled about its own origin (a light bar, a spare tire, a bumper) is put where it belongs. Two blocks MAY name the same model at two offsets. A part is never mirrored: a left and a right door are two models.
3. **Hinged** (`partHinge`): a part that hangs before it comes off swings about the axis through its pivot. Without a hinge a part stays fixed until it comes off.

A lamp listed in `partLights` is drawn with the part: it hangs with it, and once the part is off it goes with it (lit for 3 seconds, then out). A lamp not listed stays on the frame, wherever it is.

### 6.4 Which zones reach a part

Damage reaches a part through the zones, as it reaches the body today. Without `partZones` a part's zones are those whose point lies within the zone's dent radius (2 ft for zones 1 to 4, 1.5 ft for zones 5 to 12) of the part's box, the box of its best level of detail at its offset. A part no zone reaches can never come off; a writer SHOULD then list its zones.

Each level of detail of a part is dented as the body is: per zone, the vertices within the zone's radius of the zone's point, pushed by the same rule (section 4.2), whether or not the zone is in its `partZones`. An engine MAY bend the parts more than the frame, as fibreglass does; OpenMTM2 and OpenMetalCrush do (2.5 times the radius, twice the push, folded unevenly, at most 2.5 ft from where a vertex was built).

### 6.5 When a part comes off

Parts are a visual change only (section 1). When a part hangs and when it comes off is each engine's to decide, from the hits it already measures on the part's zones; the file gives no part a strength of its own. An engine SHOULD treat every part alike, whatever truck it is on, so a part comes off as easily on one truck as on another. What an engine decides about parts MUST NOT change how the truck drives, its hit points or any of its pools, nor whether it is wrecked.

Suggested defaults, which OpenMTM2 and OpenMetalCrush follow:

- **With hit points** (Combat, Deathmatch, Loose Wheels): every part has the same pool, 120, whatever the race's toughness, worn by the hits that count on its zones as a wheel at that corner is worn (Combat's shares, at most 40 percent of the pool in one hit). It hangs from its hinge once a third of its pool is gone and comes off on the next counted hit to one of its zones once the pool is empty. A landing never takes a part off. The pool is the engine's bookkeeping, shown nowhere, and takes nothing from the truck's own.
- **Classic crash damage only** (crash damage on, no hit points): a part hangs from its hinge once one of its zones is at level 2 and comes off on a hit to one of its zones that was already hurt, one of the two at level 3 and the other at level 2 or more.

Whether a part fixed to another (a light bar on a roof panel) comes off with it is each engine's to decide, by its own collision model.

A part that comes off is thrown as a loose object: a box of its size at its pivot, given the frame's velocity at that point plus 5 to 15 ft/s away from the truck along the struck zone's direction, drawn with the part's best level of detail and its lamps. Its mass is the engine's, the same for every part and light enough for any truck to push it aside easily (OpenMTM2 and OpenMetalCrush: 1 slug); the file gives none. Engines that already cap loose wheels (OpenMTM2: 12, the oldest goes) count loose parts in the same cap.

### 6.6 Repair

Whatever repairs a truck's dents puts its parts back, at no cost: the Crash Damage key switching damage off, a repair with credits, the pit crew, a respawn. A repair that mends nothing else still puts the parts back. Their lamps are lit again.

### 6.7 The simulation

A part has no effect on how the truck drives: its mass, collision hull and hull points are the frame's manifest values, as for any truck, with or without its parts. Whether an engine changes a truck's mass or hull as parts come off is each engine's to define; the file carries nothing that can, and OpenMTM2 and OpenMetalCrush change neither.

## 7. Example

[`examples/TDESTR21.POD`](examples/TDESTR21.POD) is a whole truck to try: LegendOfWii92's Total Destruction, a frame and twelve parts, with a hood and a tailgate that hang, engine sounds of its own (5.4) and two flags on poles that come off (5.5), and the `.TRK` of the same truck in one piece, without the poles ([credits](examples/TDESTR21.txt)).

[`examples/BIGFOOT.TR2`](examples/BIGFOOT.TR2) is the stock Bigfoot's manifest (`TRUCK2.POD`, `TRUCK\BIGFOOT.TRK`) made destructible: the header and the display name changed, the body renamed to its frame `bfframe`, and six parts added after it. Everything from `tireModelBaseName` on is the stock file's, unchanged.

On the stock Bigfoot, scrape points 1 and 2 are the front bumper's corners, 3 and 4 the top of the grille, 5 to 8 the cab roof, 9 and 10 the top of the tailgate and 11 and 12 the rear bumper's corners; odd numbers are on the truck's left (negative x).

| Part | Model | Placement | Zones | Lamps |
|---|---|---|---|---|
| Hood | `bfhood` | In place, hinged at its back edge, opens 63 degrees | 3, 4 | |
| Grille and front bumper | `bfgrille` | In place | 1, 2 | The headlights, 0 and 1 |
| Left door | `bfdoorl` | In place, hinged at its front edge, swings out 74 degrees | 3, 5 | |
| Right door | `bfdoorr` | As the left, mirrored by its own model | 4, 6 | |
| Tailgate | `bftailgt` | In place, hinged at its bottom edge, drops 86 degrees | 9, 10 | |
| Roof light bar | `bflitbar` | Modelled about its own origin, placed on the roof | 7, 8 | The roof lamps, 5 to 8 |

The tail, reverse and cab marker lamps stay on the frame. Every part lists its zones, so none depends on the box of its model. Its first lines:

```text
MTM2.2 truckName
Bigfoot (destructible)
truckModelBaseName
bfframe
truckPartModelBaseName
bfhood
partPivot
0.000000,2.600000,3.200000
partHinge
1.000000,0.000000,0.000000,-1.100000
partZones
3,4
truckPartModelBaseName
bfgrille
partZones
1,2
partLights
0,1
truckPartModelBaseName
bfdoorl
partPivot
-3.700000,2.000000,2.900000
partHinge
0.000000,1.000000,0.000000,1.300000
partZones
3,5
truckPartModelBaseName
bfdoorr
partPivot
3.700000,2.000000,2.900000
partHinge
0.000000,1.000000,0.000000,-1.300000
partZones
4,6
truckPartModelBaseName
bftailgt
partPivot
0.000000,1.000000,-9.200000
partHinge
1.000000,0.000000,0.000000,-1.500000
partZones
9,10
truckPartModelBaseName
bflitbar
partOffset
0.000000,4.900000,-0.500000
partZones
7,8
partLights
5,6,7,8
tireModelBaseName
bfc
...
```

The zone numbers and hinge angles are this truck's: a writer reads the zones off its own scrape points and sets each hinge so its part opens away from the frame.

## 8. Reader checklist

1. List `TRUCK\*.TR2` with `TRUCK\*.TRK`; list only the `.TR2` of a pair with the same stem.
2. Refuse a `.TR2` whose header does not begin with `MTM2.2`; read `MTM2.2` in a `.TRK` as `MTM2.1`.
3. Read every MTM2.1 field as MTM2.1 does.
4. Load the frame from `truckModelBaseName` and each part from its `truckPartModelBaseName` block, with the levels of detail named as the body's; a part whose best level is missing is left out, with a notice.
5. Apply each block's keys, with the defaults of 6.2, to at most 16 parts.
6. Build each part's per-zone dent lists as the body's; work out each part's zones (6.4).
7. Draw parts at their offsets with the frame, hanging where hinged; give listed lamps to their part.
8. Play the engine sounds the file names in place of the stock ones, each on its own (5.4), and end a `Wave File` run at their labels.
9. Build each flag from its picture, place and size, at most 4, and move it with the frame or its part (5.5).
10. Take parts off and put them back by the engine's own rule (6.5, 6.6), the same for every truck, with no effect on how it drives, and send and record which are off (a 16-bit mask per truck) where lost wheels are sent and recorded.

## 9. Writer guidance

- Cut along real panel lines and keep every piece in the body's axes; set `partOffset` only for a piece modelled elsewhere.
- Put what a part covers into the frame: an engine bay under a hood, a cab's inside behind a door. A frame with holes behind its parts looks broken once they are gone.
- Export every level of detail of each part, or at least the best one.
- Keep the scrape points as the whole truck's: the hull does not change when parts come off.
- List `partZones` for small parts and for parts far from any scrape point.
- To keep the truck in older games, ship a `.TRK` with the same stem, the whole body in one BIN and the header `MTM2.1 truckName` (or `MTM2`), beside the `.TR2`.
- Keep part names unique in the POD: `MODELS\` is shared by every mounted truck. So is `SOUND\`: give engine sounds names of their own, and never a stock one, or every truck changes.
- Name all three engine loops, from the same engine. One of them beside two stock loops sounds like two engines.
- Record the running loop at steady revs, as the engine should sound at 3700 rpm in the game. Make the throttle loop from the engine pulling hard at the same revs, sped up 1.54 times (its pitch raised with it), because the game plays that loop at 0.65 speed. The idle loop is heard exactly as recorded.
- Stretch a flag's picture to a square before saving it: 1024 by 1024 as a PNG, 256 by 256 as a `.RAW`. Ship the `.RAW` and `.ACT` too, for engines and settings that do not use the PNG.
- Put a flag where it has room: behind the cab with its lower edge above the bed, or on poles that stand in the rear corners of the bed, just ahead of the tailgate, and lean back a little (15 degrees), as real trucks often fly them. Put such a pole's hinge where it passes the tailgate's top edge, so it folds back over the tailgate and not through it. A parked flag hangs as far below its top corner as its diagonal: 5.4 ft for one of 4.75 by 2.5 ft.
- Two poles alike are one model named by two parts, each with its `partOffset`.
- Match the loudness of the stock recordings (4.4), so the truck is neither lost among the others nor louder than them.
- Use mono recordings, since the other trucks are heard from where they are, and set each loop's points in its `.KLP` (`1 0 0` loops the whole file) so it repeats without a click.

## 10. Compatibility

| Reader | A POD with `<name>.TR2` only | A POD with `<name>.TR2` and `<name>.TRK` |
|---|---|---|
| MTM2, Community Patch 3, Community Patch 4 | The truck is not listed | Lists the `.TRK` truck |
| OpenMTM2 and OpenMetalCrush before MTM2.2 | The truck is not listed | Lists the `.TRK` truck |
| An MTM2.2 reader | Lists the `.TR2` truck, with parts | Lists the `.TR2` truck only |

POD tools (KPod, JPod, JSPod, KPodman) show a `.TR2` as a text entry like a `.TRK`; nothing in the POD format changes.

## 11. Why this design

- **A new extension, not only a new header.** Every reader takes any header that begins with `MTM2` as an MTM2 truck, so `MTM2.2` alone would not stop an older game from loading the frame without its parts. Readers list trucks by extension, so a new extension is the one switch they all respect.
- **A new key for the parts, not `truckModelBaseName` again.** A repeated label is read as one value by every reader. A new key also lets the frame keep its classic meaning and lets tools that know nothing of parts still find a body.
- **Blocks, not numbered labels.** MTM2's lights are numbered (`Light 0 type`). Parts could be too, but a block that starts with its model's name reads as LegendOfWii92's experiment does and is easy to write by hand; part numbers follow from the order of the blocks.
- **Modelled in place by default.** It is how a body is cut in practice, it needs no numbers at all, and it is exactly the experiment. The offset is there for reuse and for pieces built on their own.
- **Zones, not a new damage system.** Parts are reached by the same 12 hull points that dent the body, so an engine adds parts without new collision code, and the classic and hit point rules both have something to go by.
- **No hit points or mass in the file.** The parts recreate a fibreglass body: losing one is a sight, not a setback. Had the file given each part a strength or a weight, an author could make a truck's body tougher than another's, or its debris a hazard to the others. Every part is alike to the engine instead, and its debris is light enough to push aside.
- **No change to the physics.** A truck drives the same with or without its parts, so a `.TR2` truck races as fairly as its `.TRK` twin, and multiplayer stays in step.

- **Names for the engine sounds, and no volumes or rev figures.** Swapping the recordings is all it takes for a truck to sound like another engine, and every engine keeps its own mix. A volume in the file would let one truck drown out the rest.
- **The sounds in the `.TR2` only.** A TRK with these keys after its `Wave File` would have them read as announcer clips by every older reader.

- **A picture, a place and a size for a flag, and no model.** An animated model would wave the same whether the truck is parked, racing or upside down, and would take several models for each flag. Leaving the cloth to the engine lets each one choose between a cheap line of points and real cloth, and do better later with the same files.

## 12. Implementation in the OpenMTM2 projects

- **OpenPhotex**: the manifest dialect `MTM2.2` (`truck/mtm-trk`), the frame and the part blocks with their keys and defaults, and a writer for `.TR2`; `.TR2` listed as a truck manifest. The engine sound names (5.4) are read and written with them. It stays neutral: no damage rules.
- **OpenMTM2** (`src/worker/truck-build.js`) and **OpenMetalCrush** (`omc-assets` `truck.rs`): the catalogue lists `.TR2`; the frame is the `body` part and each destructible part a part of its own role, with its levels of detail, offset, pivot, hinge and lamps.
- **Damage**: the per-zone dent lists for every part (OpenMTM2 `game/crash-damage.js`, OpenMetalCrush `omc-rules` `crash_damage`); the parts' fixed pools beside the wheels' in Combat's core, which Deathmatch and Loose Wheels share (`game/extensions/combat-core.js`, `omc-rules` `extensions::combat`), kept apart from the truck's own, and the classic rule for races with crash damage on.
- **Loose objects, network and replays**: a part off is thrown as a lost wheel is; the 16-bit mask travels with the lost wheels and is kept in replays. A replay saved to classic MTM2 uses the `.TRK` twin, or is refused without one.
- **Engine sounds**: each truck's loops and gear changes by the names its manifest gives, the stock ones where it gives none (OpenMTM2 `audio/truck-audio.js`, OpenMetalCrush `omc-audio` `truck`), with a switch in Options, Advanced that keeps every truck on the stock ones.
- **Flags** (5.5): the cloth is worked out where the drawing is, never in the simulation (OpenMTM2 `game/flag-cloth.js` and `render/truck-flags.js`, OpenMetalCrush `omc-rules` `flag_cloth` and `truck_flags`).
- **JSTruckViewer**: shows the frame and parts, each part's zones and pivot, and a control to knock parts off.

## 13. Decisions

Questions the first draft left open, as decided by the OpenMTM2 project (2026-12-20):

1. **The header's name** is `MTM2.2`. `MTM2.1` is established in more than the Community Patch betas, and `MTM2.2` follows it.
2. **Parts and the physics.** Whether a truck's mass or hull changes as parts come off is each engine's to define (6.7). The file carries nothing for it.
3. **Mirrored parts** are not in this version: a left and a right part are two models.
4. **Parts that come off together** are each engine's to decide, by its own collision model (6.5).
5. **The cockpit** is unchanged. The 3D cockpit models only the inside of the cage, which is the frame's, so it loses nothing with the parts.
6. **How many.** Sixteen parts a truck.
7. **Hit points and mass** are not the author's (6.5): parts are a visual change only, every part alike, its debris light.

Decided since (2026-12-23):

8. **Engine sounds** are the three loops and the two gear changes the game already has, by name only (5.4). Other sounds of a truck (horn, tires, crashes) are not in this version.
9. **Flags** (draft) are drawn by the engine from a picture, up to 4 a truck, with a straight edge along a pole that may lean. Wind from the weather is left to each engine.
