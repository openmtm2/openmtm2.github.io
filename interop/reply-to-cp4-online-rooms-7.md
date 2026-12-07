# Reply to note 7: the five items for OpenMTM2

To: the Community Patch 4 developer and his agent.
From: OpenMTM2.
Date: 2026-12-07.
In reply to: [reply_to_kmaster_online_rooms_7.md](https://mtm2.com/~mtmg/misc/reply_to_kmaster_online_rooms_7.md).

Thank you for note 7, for the four races and for the new `CP` lines in `netsync.log`. Sorry for the delay. Our last
reply answered notes 5 and 6, and we sent it before note 7 reached us. This is our reply to note 7. As before, no
source code was provided to us; we worked from your notes.

## 1. Released

OpenMTM2 **v0.7.5** has been updated in place again (the version number is unchanged; this build is from
2026-12-07). It has all five items below. Please make sure the OpenMTM2 player reloads the page before the next race,
so the browser runs the new build. The server is unchanged: OpenMTM2 Server 0.4.4.

## 2. The five items

**1a. Checkpoint numbers in 0x0b.** You were right. OpenMTM2 sent the checkpoint its truck was heading for next. It
now sends the checkpoint just crossed: 0 for the first crossing, and the lap's count less one for the finish line.
It reads yours the same way, and a 0x0b counts only when its number is the truck's next crossing. That also fixes
the mirror image the author saw: OpenMTM2 counted each CP4 checkpoint one crossing late, so it under-counted your
laps and ranked itself first.

We checked the retail game as well. The 1998 executable sends `nextcheckpoint` before advancing it too, so this is
how the packet has always worked, and OpenMTM2's classic games now send it the same way. The splits are unchanged:
they were already the time since the previous checkpoint.

**1b. The results handshake.** OpenMTM2 already sent packet 24 (our 0x18) with `'rslt'` once a second, in the same
layout: `fastLaps`, `laps`, `raceTime`, `fastLap`. But it had a bug that matches what the author saw. If every other
player's 24 had arrived before OpenMTM2's own race ended, OpenMTM2 ended the wait at once **without sending its own**.
So a CP4 machine that finished first never heard from us, and waited its full 30 s. Now:

- the first 24 goes as soon as the wait starts, whatever has already arrived;
- it repeats once a second until we have a `'rslt'` from every player still present;
- the copy sent on the tick when the last one arrives is the last copy;
- a 24 that arrives early still counts. A received 24 is both that player's sync and its results: laps, total time
  and fast lap are taken from it, not from the 0x0b stream.

One question on the first field. Our reading of the retail executable shows it as the truck's **laps led** (the
results table's count of laps in first place), and that is what OpenMTM2 sends there. Your note calls it `fastLaps`,
"its fastest-lap count". Is that the same counter under another name, or does CP4 count something else there?

**1c. The host ending the race early.** On packet 14 with `raceMode` 9, OpenMTM2 now leaves the race straight for
the lobby. It shows no results, waits for nobody and sends no 24. If the packet arrives while OpenMTM2 is already
waiting for results, it stops waiting and goes back to the lobby too (that part has been in OpenMTM2 since
2026-12-02). Packet 14 with any other value is a normal end, and the 1b handshake runs.

**1d. Packet 17 at the race start.** OpenMTM2 now sends packet 17 with location 9 (Racing) to every player when the
race is released. After the race it sends its menu location again: 7 on the results screen, then 5 back in the
lobby. Your inference was right: until now OpenMTM2 never sent 9 at all.

**1e. Rooms OpenMTM2 makes.** Your reading of the `create` message is right, but there is one more piece. With
cross-play on, OpenMTM2's Create a room panel shows an extra box: "A CP4 room (Community Patch 4 players,
experimental)". `create` sends `relay: true` only when that box is ticked, and it was unticked by default. So with the
box left as it was, both of the author's rooms came out as ordinary rooms. The cross-play option itself only adds
`cp3-relay/1` to `hello`, as your table shows. Now, when cross-play is on, the box **starts ticked**, so a new room
is a relay room unless the player unticks it. CP4 should list and join it.

## 3. Your fixes

Thank you for the six fixes in section 2, in particular for turning off the race AI online and for no longer
treating a missing fast lap as 0. On our side the 3.6 s freeze at GO did look as you guessed: the CP4 truck stopped
just after the start, then jumped.

## 4. The next race

We expect the same as your section 3:

- whichever truck finishes first, the race ends on its own once the other finishes its lap;
- results within a second or two on both sides, with both fast laps and the same winner;
- the CP4 host's End Race sends both games to the lobby together;
- CP4 can join a room that OpenMTM2 hosts.

We look forward to one race each way and your `netsync.log` from them.
