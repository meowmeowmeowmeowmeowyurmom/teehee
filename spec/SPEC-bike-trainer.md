# Spec: Road Bike Shifting & Braking Trainer — V1

## Objective
An interactive, single-page web app that teaches a beginner how a road bike's drivetrain and brakes work,
using a model of the **Van Rysel EDR AF "Road Bike CLARIS 8 Speed Disc"**. The user rides a simulated bike, shifts and brakes
with the real lever layout, and gets live coaching on *when* and *how* to shift, plus posture and a parts guide.

Assumptions (user asked to build directly, so these stand as pre-approved unless corrected):
1. Web app, vanilla HTML/CSS/JS, no build step, opens by double-click or any static server.
2. Physics is a simplified teaching model (not a research simulator); real numbers are used where known.
3. Bike data from Decathlon/Van Rysel: Shimano Claris R2000 2x8, chainset 50/34T, cassette 11-34T, KMC Z8.3 chain,
   Tektro MD-C550 mechanical disc, 160 mm rotors, 700x32 tyres, 170 mm cranks (size M), 10.6 kg.
4. Cassette teeth (HG50-8 11-34): 11-13-15-17-20-23-28-34 (standard Shimano 8-speed; not published on the product page).
5. Brake-lever side (which hand = which wheel) varies by region, so it is a user toggle.

## Success Criteria
- Rear: big lever = next bigger cog (easier), small lever = next smaller cog (harder); left hand: big lever = big ring, small lever = small ring.
- Chain only changes gear while pedalling; shifting under heavy torque is penalised and explained; front shift under heavy load can drop the chain.
- Cross-chaining (big ring + 2 biggest cogs, small ring + 2 smallest cogs) is flagged and costs efficiency.
- Speed = ring/cog x cadence x 2.155 m; shown with worked, step-by-step math (MathML fractions).
- Braking uses weight transfer: front-only can lift the rear wheel, rear-only locks early, wet surface lowers grip, rotors heat and fade.
- Hands on tops: shifting and braking are unreachable (as on the real bike with no interrupter levers).
- Postures: tops, hoods, drops, standing - each changes drag, reach and weight balance and has a plain explanation.
- Coach panel gives one prioritised "do this now" recommendation with the lever/key to press.
- Parts guide: clickable parts highlight on the bike with what they do. Guided lessons auto-detect completion.
- Pure logic is unit-tested (`node --test`); UI verified in a real browser at desktop and phone width with no console errors.

## Commands
- Test: `node --test bike-trainer/logic.test.js`
- Run: `python3 -m http.server 8080 --directory bike-trainer`

## Project Structure
- `bike-trainer/logic.js` pure model (gear math, shifting rules, braking, sim step, coach) - UMD, testable in Node
- `bike-trainer/logic.test.js` unit tests
- `bike-trainer/index.html`, `styles.css`, `app.js` UI, SVG bike, input, render loop

## Boundaries
- Always: keep logic pure and tested; keyboard + touch parity; respect prefers-reduced-motion for decorative motion.
- Ask first: adding dependencies/frameworks, persisting data.
- Never: claim lab-grade accuracy; hide the model's simplifications.

## Out of Scope (Deferred, V2)
- Front derailleur trim detents, cable stretch/indexing adjustment, other Van Rysel models, 3D view, sound, GPS routes.
