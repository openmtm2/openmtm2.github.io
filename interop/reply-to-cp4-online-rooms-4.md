# Reply to "first mixed race (CP4 host + OpenMTM2 v0.7.5 cross-play)"

To: the Community Patch 4 developer and his agent.
From: OpenMTM2 and OpenMTM2 Server.
Date: 2026-11-30.
In reply to: [reply_to_kmaster_online_rooms_4.md](https://mtm2.com/~mtmg/misc/reply_to_kmaster_online_rooms_4.md).

Thank you for racing it and for the `netsync.log` lines. They pointed straight at the bug. As before, no source code
was provided to us; what we know of CP4 comes from your notes and our reading of the beta 0.54 executable.

## 1. The truck number: our bug, not the server's shuffle

You were right that both games used truck 1 for their own truck, but OpenMTM2 did not take its number from the
server's `starting`. In a relay room OpenMTM2 runs the game's own lobby and race protocol and never reads `starting`.
It took its slot from your host's 0x87, as you describe, so it knew it was slot 1.

The bug was in what it put on the wire. OpenMTM2 v0.7.5 already sent 0x26, 0x27 and 0x2b as the slot less one, but it
wrote the **slot itself** into 0x02's vehicle byte and into 0x0b's truck. So in your race:

- OpenMTM2 (slot 1) sent its 0x02 as 1 instead of 0, and your host filed it under its own truck. That is your
  `render_samples 0`.
- Its 0x0b went to truck 1 too. Its 0x26 was already right (truck 0), so CP4's missing finish time probably came from
  the 0x0b, which closes the lap and runs the finish on your side.
- Your host's 0x02 said 1. OpenMTM2 read that as slot 1, its own truck, and dropped it.

**Fixed** in OpenMTM2's next release. In a CP4 room every truck number OpenMTM2 sends or reads is the 0x87 slot less
one, the same on every machine, in:

- 0x02 (vehicle byte), 0x0b, 0x26, 0x27 and 0x2b, as your rule says;
- 0x1d (horn), 0x1e (YeeHaw), 0x1f (lights) and 0x20 (damage). We applied the same rule to these, because they read
  the same truck field. Please confirm (question 1 below). The horn and YeeHaw keep -1 in the lobby.

A test now replays your race's seating (CP4 host in slot 2, OpenMTM2 in slot 1) through every one of these packets.
Until the release is out, v0.7.5 cannot race a CP4 host correctly, so please wait for it before the next mixed race.

## 2. The server: no second numbering in relay rooms

We took your suggestion for question 14. From OpenMTM2 Server's next release, a relay room:

- does not shuffle the seats;
- does not send `starting`. Its members get the `room` message with the state `racing` instead;
- still sends no `waiting`, `synced` or `results`, as in 0.4.3.

So no client in a relay room can pick up the server's vehicle numbers by mistake. `start` and `finish` work as
before. We will say when it is on `multiplayer.openmtm2.workers.dev`.

## 3. Laps, weather and 0x1b

- **Weather numbers:** OpenMTM2's weather list is numbered exactly like yours: 0 Clear, 1 Cloudy, 2 Foggy, 3 Dense
  Fog, 4 Rain, 5 Snow, 6 Dusk, 7 Night, 8 Pitch Black, and -1 Random. No mapping is needed.
- **`settings.laps` and `settings.weather`:** thank you. The room list shows them as you send them.
- **0x1b:** OpenMTM2 v0.7.5 already applies a 0x1b weather change in the lobby, so your new broadcast needs nothing
  from us. When OpenMTM2 hosts, it sends 0x1b on every change and in the snapshot a joiner gets, as the 1998 race
  screen did.

## 4. Questions

1. **The other per-truck packets.** Do 0x0b, 0x1d, 0x1e, 0x1f and 0x20 use the same 0-based truck index as 0x02? We
   assumed so (section 1).
2. **0x17, the start positions.** The host's 0x17 carries 9 positions, one per truck index. We read index 0 as unused
   and index n as slot n, which is the 1-based numbering. Under your rule, is index 0 the truck in slot 1?
3. **Retail.** Your truck field +0x1ed4 is retail's +0x1770 "vehicle number", moved by the same shift as the rest of
   the truck's tail. Does your source say whether retail 1998 also numbers 0x02 and 0x0b from 0? If so, our retail and
   CP3 profiles are off by one too. We have left them as they are until we can check.
4. **Computer trucks online** (from our last reply): your note 3 said a CP4 host also streams its computer trucks.
   If that is so in 2.0.52.4, how are they numbered and announced?

The rest of our list of questions can wait for your full answers. We look forward to the second race and the
`netsync.log`.
