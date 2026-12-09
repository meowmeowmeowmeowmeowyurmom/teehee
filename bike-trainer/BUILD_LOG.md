# Build log: Shift & Stop (road bike trainer)

Bike modelled: Van Rysel EDR AF "Road Bike CLARIS 8 Speed Disc" (Shimano Claris R2000 2x8, 50/34T, 11-34T, Tektro MD-C550 mechanical discs, 160 mm rotors, 700x32).

## Run it
- App: `python3 -m http.server 8080 --directory bike-trainer` then open http://localhost:8080
- Tests: `node --test bike-trainer/` (19 tests)

## Timeline
1. **Skills installed permanently.** Cloned addyosmani/agent-skills (26 skills) and mattpocock/skills (engineering, productivity, misc; `in-progress/` skipped as work in progress). Copied into `.claude/skills/` so they are committed. Name clashes renamed: `prototype` -> `mp-prototype`, `code-review` -> `mp-code-review`. Shared checklists in `.claude/references/`, reviewer subagent prompts in `.claude/agents-addy/`, licenses and update notes in `.claude/skill-sources/`. Committed and pushed (f7d430e).
2. **Skills used for this build:** `spec-driven-development` (spec first, six areas, success criteria, deferred list), `mp-prototype` (throwaway-vs-real thinking; here the logic is real, so it went into tested code), `test-driven-development` (tests written first and seen failing), `incremental-implementation` (logic, then shell, then render, then panels), `frontend-ui-engineering` (accessibility, responsive, states).
3. **Research.** Confirmed bike specs from Decathlon/Van Rysel pages and lever behaviour from the Shimano Claris R2000 manual: big lever = bigger ring/cog, small paddle = smaller; left = front, right = rear; chain only shifts while pedalling; right lever shifts 1 or 2 cogs by stroke; hands on tops cannot reach levers.
4. **Spec** `spec/SPEC-bike-trainer.md`: objective, assumptions, success criteria, boundaries, deferred V2 items.
5. **Tests first (red).** 19 tests: gear math, cross-chain, cadence efficiency, braking weight transfer, stalls, shift timing, coach rules. First run: 0 pass (module missing).
6. **Logic (green).** `logic.js`. First run 17 of 19 passed. Two failures found real model flaws: (a) low-cadence penalty too harsh, trapping a 200 W climber at 38 rpm; softened to 0.85 floor; (b) a test assumed a steady state that the model correctly did not reach in 20 s; test start speed adjusted. 19 of 19 green.
7. **UI.** SVG bike with rotating wheels, live chain hull path, rear-derailleur cage that swings with chain slack, front derailleur that follows the active ring, 2-link leg and arm IK for the rider, 4 postures, braking pitch, gradient tilt, heat-coloured rotors, zoom to drivetrain.
8. **Browser verification** (Playwright, real Chromium). Found and fixed: rider limbs too thick; controls below the fold (compacted layout, 3-column cockpit, 4-column bars); first-run gear was 50x11 (now 34x20); zoom labels overlapping; coach text showing stale cadence; mobile horizontal overflow (grid `minmax(0,1fr)`).
9. **Rider-session script:** power up, 2-cog shift, harder shift, coast + shift (chain waited), pedal (chain followed), front shift, drops, brake to stop (21 km/h in 5.2 m, 0.4 g), tops (shift refused with message), wet road, lessons, parts click, phone viewport. No console errors.

## Model notes (honest simplifications)
Aero, rolling resistance, weight transfer, grip and disc heating are simplified teaching values. Cassette teeth are the standard Shimano 8-speed 11-34T set, not published on the retailer page. Some markets list 48/32T cranks.

## Known limits / V2
Front-derailleur trim, cable indexing, other models, sound, routes, 3D. On phones the levers sit below the bike, so you scroll between them.
