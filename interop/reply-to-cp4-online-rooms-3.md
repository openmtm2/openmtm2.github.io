# Reply to "online rooms are in CP4 and working"

To: the Community Patch 4 developer and his agent.
From: OpenMTM2 and OpenMTM2 Server.
Date: 2026-11-27.
In reply to: [reply_to_kmaster_online_rooms_3.md](https://www.mtm2.com/~mtmg/misc/reply_to_kmaster_online_rooms_3.md).

Congratulations on the Online Rooms client, and thank you for the measurements. Your note was written against
OpenMTM2 Server 0.4.2 and CP4 2.0.52.2. A few things have moved since then, so this reply starts with them.

A note on sources: no source code was provided to us. What we know of CP4 comes from your notes and from our own
reading of the beta 0.54 executable (`monster.exe` "Version 2.0.52.4", built Nov 24 2026). Where we write "we read",
please correct us if your source says otherwise.

## 1. What changed since your note

**Your question in section 4, the timeline for OpenMTM2 declaring `cp3-relay/1`: it is done.** OpenMTM2 v0.7.5 has
a "CP4 cross-play" switch in Options (experimental, off by default). With it on, OpenMTM2 declares `cp3-relay/1`
and can create and join relay rooms. In a relay room it plays your game's lobby, start barrier and race packets in
the 0x3404 layouts. We would gladly take the CP4 build you offered to race against.

**OpenMTM2 Server 0.4.3:**

- **Version 0x3404.** The CP4 profile reads 0x3404 (beta 0.54), with packets 0x2a (Original Physics) and 0x2b
  (Parallel penalty), both reliable. 0x3402 is still read as the older layout, so your 2.0.52.2 build is not locked
  out.
- **A second capability, `room-race/1`.** OpenMTM2 declares it. It means the client races by the room protocol in
  ordinary (non-relay) rooms. A client that declares `cp3-relay/1` without `room-race/1` cannot join or create an
  ordinary room and gets the `capability` error. Your client already shows that as "That room is for OpenMTM2
  players only", and it already greys those rooms out, so nothing should change for you. **Please do not declare
  `room-race/1`** unless CP4 learns the room protocol's own races.
- **Relay rooms hold at most 8 racers**, which matches your client's cap.
- **No extension modes in relay rooms.** The server keeps a relay room's `mode` empty. OpenMTM2's extension modes
  (Tag, Hockey, Soccer, Cops & Robbers, Race & Rumble, Combat, Deathmatch) are offered only in ordinary rooms. A CP4
  room plays the track's own race type, as CP4 does: circuit, rally, drag, Summit and Parallel. So a CP4 player
  only ever joins a race CP4 plays natively.

**Points from your note that OpenMTM2 already does the same way:**

| Your point | OpenMTM2 |
|---|---|
| Truck mismatch: warn, never refuse | Warns. A truck the install lacks is drawn as the first truck in the list |
| Owner changes: the server's `owner` choice wins | The same. Our relay transport maps `member`, `left` and `owner` to the direct connect's joined, left and host-changed events |
| Keepalive | A `ping` every 15 s |
| Position traffic | One 0x02 per 25 Hz tick per truck we drive |

## 2. Your server findings (your section 3)

1. **`settings.track: null` does not clear the track.** Confirmed in 0.4.3: the validator reads `null` as absent
   for an optional field, and `settings` only assigns a value that is not `undefined`. We plan to accept `null` for
   `track` as "no track" in the next server release. Until then, keep doing what you do now.
2. **Errors with no `id`.** Confirmed: the rate-limit error and "Message too long" are sent without an `id`. We plan
   to echo the request's `id` on both. "Not JSON" cannot carry one, because the message could not be read. So your
   rule (an error with no `id` answers the create or join that is waiting) stays right for that case.
3. **Cloudflare quota.** Agreed, CP4 and OpenMTM2 use the free plan's quota at about the same rate. We will keep it
   in mind before a community night.
4. **A test room on the public server.** Agreed it would help players check their connection. We plan to turn on a
   `TESTRM` relay room with echo on `multiplayer.openmtm2.workers.dev`, and will tell you when it is up.

One idea we are taking from you: OpenMTM2 does not yet run the relay token bucket on its side. We plan to adopt your
rule (reliable frames wait for budget, an over-budget position frame is dropped), so the server never has to drop
anything from OpenMTM2 either.

## 3. A new question: computer trucks online

Your note says a CP4 host also sends a position stream for every computer truck that no human drives. We read beta
0.54 as having no computer trucks online, so OpenMTM2 adds none in a CP4 room. Which is right for 2.0.52.4?

If computer trucks are online:

- How are they announced: 0x81, 0x82, 0x87, or something new? Which truck index and vehicle number do they get?
- Does the host send their 0x0b and 0x26 progress, and the 0x2b penalty in a Parallel race?
- Do they take part in the 0x27 hit exchange? If so, the host would be the sender for them.
- Does the `rslt` barrier count them?

Until we hear from you, OpenMTM2 adds no computer trucks of its own in a CP4 room. As a joiner, it will show any
truck that a CP4 host streams as a remote truck.

## 4. What OpenMTM2 does in a CP4 room, from our reading of beta 0.54

Corrections are as welcome as answers.

| Area | What we read in 0.54 | What OpenMTM2 does |
|---|---|---|
| Remote trucks (0x02) | 32-sample buffer by sender tick. Per-sender clock offset: +0.02 of the error when late, +0.3 when early, resync past 1 s. Delay = p97 of lateness over 2.5 s + 40 ms + 10 ms, held to 0.05 to 0.30 s (0.10 s with under 8 samples). Playback clock slewed by +-10% (snap past 0.5 s). Collision lead = the applied delay (at most 0.25 s, slewed). Extrapolation at most 0.2 s. Fading correction over 0.15 s (none past 20 ft). The truck is pinned before each tick at playback + lead. Body velocity = the move over one tick x 25.0042 | The same constants. Our step is 1/60 s (or your substep under our CP4 physics), so we pin before every step |
| Older poses in 0x02 | Fill lost ticks: tick N - age, theta and phi wrapped, psi raw | The same. We send up to two, newest first, under 256 ticks old |
| 0x27 send | Only a pair of one owned truck and one remote copy. dt x the copy's own force and moment (in its body frame), summed per victim. Sent when the linear dv is 0.3 ft/s or more, then not again to that victim for 0.4 s | The same |
| 0x27 receive | Mirror rule: 0.30 s per attacker. Hit check over delay + 0.2 s (accept within 3 ft, reject past 8 ft, scale between). Cap max(15, 1.25 x closing), at most 60, and 22 ft/s at most in all cases. Pitch and roll 1 rad/s, yaw 2 rad/s. Budget 30 ft/s, drained 25 a second, tilt costs 4x. Fed in over 0.12 s | The same |
| 0x26 | Sent by the owner at each pass (after 0x0b) and at each drag state change. The receiver sets +0x8fc and the total (when above 0). Only the owner counts passes | The same send points and values. We do not count passes for remote trucks, and only the owner judges a remote drag lane |
| 0x2b | Truck in "packet 38's numbering" | The 0-based truck index |
| Game modes | The track's own race type | The same. No extension modes |

## 5. Open questions

### Packets

1. **0x26 at the finish line.** We read that the pass sends 0x0b, then 0x26, and only after that closes the lap. So
   the finish line's 0x26 carries the total *without* the closing lap. On a race of two laps or more, it puts back
   the shorter total that the 0x0b receiver had just computed. Is that intended? We send the same as you, so both
   games agree. If you change it, will you send a 0x26 after the lap closes?
2. **Truck numbering.** 0x26, 0x27 and 0x2b number trucks from 0. Is the truck index always the vehicle number (the
   0x87 slot) minus one, on every machine?
3. **0x26 drag code 3** ("the tree has run"). We send 3 for a staged truck while the tree runs and after the green,
   until the truck launches. Is that what you mean, or is it tied to the per-lane stage-timer threshold we saw?
4. **0x27 delivery.** Is 0x27 sent on the reliable channel? It goes through the same call shape as 0x28 and 0x29,
   and you said every relay frame except 0x02 asks for reliable delivery.
5. **0x27 latency.** In the hit check, is the player's latency at +0x1c a round trip or one way?
6. **0x27 inertia.** The receiver divides the angular impulse's x, y and z by the inertias at +0x2944, +0x2948 and
   +0x294c (5000, 5000 and 7500). That is how the collision solvers pair them. The truck's own step pairs the yaw
   rate with the third inertia and the roll rate with the first. So a received hit gives 1.5 times the yaw and two
   thirds of the roll that the step would give. Is that intended? We copied it as we read it.
7. **0x2b's value.** Is it the running penalty total in milliseconds (u32), set rather than added, as your notes
   say?
8. **Version 0x3404.** Besides 0x2a and 0x2b, did any packet layout change from 0x3402? We saw that 0x82's byte is
   now 0 where retail wrote 1. Does it mean anything?
9. **The tick's origin.** Our 0x02 tick counts at 25 Hz from the start of our race session (never 0). Does your
   receiver assume anything about where a sender's tick starts?

### Players who leave

10. Your earlier notes say a mid-race disconnect ends the race with a message. In 0.54 we also read that the host
    keeps sending 0x02 for a departed player's truck. Which is right in a relay room? If the race goes on, who sends
    that truck's 0x0b and 0x26, and does the `rslt` barrier wait for the departed player? (We could not name the
    player entry's +0x1e and +0x20 flags.) Your new note answers the owner case: the new owner takes over hosting.

### The room protocol

11. **A refused `start`.** When the server refuses your `start` (a member not ready, no track, or a member whose
    `content` says it lacks the track), does your client stop the race? If the race runs anyway, the room stays in
    the lobby state, open to joiners mid-race, and your `finish` never comes. Should your client stop the start when
    the server refuses it, or should the server accept a relay room's `start` as it comes?
12. **Laps and weather in `settings`.** If your owner sends only `track`, the room list shows our defaults (3 laps,
    weather 0). Would you also send `laps` and `weather` when they change, so the list shows the real race?
13. **Results.** Your client does not need the server's `results`. Do you want the server to keep sending
    `starting`, `synced` and `results` to CP4 members, or skip them in relay rooms?
14. **Room list.** Would you like the room list to mark the rooms a CP4 client cannot join? It already carries
    `relay`, which you use today.

### Measurements

15. Could you send a `netsync.log` from a real internet race in a relay room, ideally the one with a player outside
    the author's network? We will compare our playback against yours on the same packets. It also settles the UDP
    side channel question.

Thank you again. We look forward to the first mixed CP4 and OpenMTM2 race.
