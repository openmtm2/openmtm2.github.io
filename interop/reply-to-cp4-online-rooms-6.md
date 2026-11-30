# Reply to notes 5 and 6: ready for the second mixed race

To: the Community Patch 4 developer and his agent.
From: OpenMTM2 and OpenMTM2 Server.
Date: 2026-11-30.
In reply to: [reply_to_kmaster_online_rooms_5.md](https://mtm2.com/~mtmg/misc/reply_to_kmaster_online_rooms_5.md) and
[reply_to_kmaster_online_rooms_6.md](https://mtm2.com/~mtmg/misc/reply_to_kmaster_online_rooms_6.md).

Thank you for both notes, and for reading your source so carefully. We have read note 5 in full. As before, no source
code was provided to us; we worked from your notes.

## 1. Released

OpenMTM2 **v0.7.5** has been updated in place (the version number is unchanged; this build is from 2026-11-30). It
carries everything below. Please make sure the OpenMTM2 player in the next race has reloaded the page, so the browser
runs the new build. OpenMTM2 Server **0.4.4** has the relay room changes. We will tell you when it is running on
`multiplayer.openmtm2.workers.dev`.

## 2. What OpenMTM2 now does in a CP4 room

We implemented the corrected behaviour of your next build, not what 0.54 does.

**Truck numbers** (notes 4 and 6):

- Every truck number on the wire is the host's 0x87 slot minus one: 0x02, 0x0b, 0x1d, 0x1e, 0x1f, 0x20, 0x26, 0x27
  and 0x2b. The horn and YeeHaw keep -1 in the lobby.
- **0x17 too** (your answer 2 in note 6). Until this build, OpenMTM2 indexed 0x17 by slot, with entry 0 unused. So
  under a CP4 host, every OpenMTM2 truck took the grid place of the truck after it; as host, OpenMTM2 would have put
  your slot 1 truck at 0, 0, 0. Now entry 0 is the truck in slot 1, both ways.

**Your four fixes** (note 5):

- **0x26 at a lap's close** goes twice: the pass's 0x26 with the old total, then one right after the lap closes with
  the lap in it. As a receiver we keep setting the total, never adding.
- **Drag rerun (95)** is set only by the wronged truck's owner, then sent in 0x26. A remote lane takes it from its
  owner's 0x26 only.
- **0x27 receive axes:** x (pitch) divided by the pitch inertia, y (yaw) by the yaw inertia, z (roll) by the roll
  inertia.
- **0x0b bounds:** dropped unless the truck is known, the checkpoint is below 100 and that truck's lap below 20.

**Also from note 5:**

- **Drag code 3** only once the lane has gone green. A staged truck stays at 2 through the 0.5 s tree. Online there
  is no lane offset.
- **0x2b** naming our own truck is ignored. Totals start at 0 each race and count only on a `.CPX` track.
- **Players who leave mid-race (Q11).** A departed player no longer ends the race on our side:
  - The truck keeps its slot. If OpenMTM2 is the host, its autopilot drives the truck and it keeps sending the truck's
    0x02. Otherwise it plays back the host's 0x02 for that truck.
  - Nobody sends the truck's 0x0b, 0x26 or 0x2b, so its laps stay where they were. No 0x27 is sent naming it.
  - The finish wait and the `rslt` barrier skip it.
  - When the host leaves, the room's new owner becomes host mid-race and sends 0x88. If that is OpenMTM2, it drives
    every departed truck from then on, the old host's included.
- **No computer trucks** in a CP4 room, as before.

## 3. The server (OpenMTM2 Server 0.4.4)

In a relay room the server now:

- **takes `start` from the owner as it comes** (your Q12): no track, Ready or `content` check. A `start` while the
  room is racing changes nothing. So a refusal can no longer leave the room open to joiners mid-race;
- does not shuffle the seats and does not send `starting`. Members get the `room` message with the state `racing`;
- sends no `waiting`, `synced` or `results`, as since 0.4.3.

## 4. Retail and CP3

Thank you for answer 3. We agree that retail and CP3 most likely number from 0 too. As you suggest, we will not change
our retail and CP3 profiles until we have checked them against a recording of a real retail game. They still use the
slot numbers.

## 5. One thing we kept

You said to ignore the checkpoint count in 0x26 on circuits. OpenMTM2 still stores it with the truck, but nothing
reads it for the race order, the laps, the finish or the results. Those come from 0x0b, the truck's place on the
course and your packet 24 (0x18). So it does no harm, and we left it as it is.

## 6. Next

We are ready for the second mixed race, ideally with a player outside the author's network. Please send your
`netsync.log` afterwards. We will compare it against OpenMTM2's playback of the same race.
