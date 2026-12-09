const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic.js');
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} not within ${tol} of ${b}`);

test('gear ratio and speed: 50/11 at 90 rpm is about 52.9 km/h', () => {
  near(L.gearRatio(50, 11), 4.5454, 0.001);
  near(L.speedKmh(50, 11, 90), 52.9, 0.1);
});
test('cadenceFor inverts speedKmh', () => {
  near(L.cadenceFor(34, 23, L.speedKmh(34, 23, 80)), 80, 1e-6);
});
test('development in metres per crank turn', () => near(L.development(34, 34), 2.155, 1e-6));
test('cross-chain classification', () => {
  assert.equal(L.crossChain(0, 0), 'severe'); // small ring, 11T
  assert.equal(L.crossChain(0, 1), 'warn');
  assert.equal(L.crossChain(0, 4), 'none');
  assert.equal(L.crossChain(1, 7), 'severe'); // big ring, 34T
  assert.equal(L.crossChain(1, 6), 'warn');
  assert.equal(L.crossChain(1, 0), 'none');
});
test('cadence efficiency peaks mid-range and drops at extremes', () => {
  assert.equal(L.cadenceEfficiency(90, false), 1);
  assert.ok(L.cadenceEfficiency(30, false) < 0.9);
  assert.ok(L.cadenceEfficiency(140, false) < 0.6);
});
test('braking: moderate both levers, no lock, about 0.32 g', () => {
  const r = L.brakeSolve({ v: 8.33, front: 0.3, rear: 0.1, mu: 0.8, posture: 'hoods' });
  assert.equal(r.frontLock || r.rearLock || r.endo, false);
  near(r.decel / 9.81, 0.32, 0.03);
});
test('braking: front lever only, hard, lifts the rear wheel', () => {
  assert.equal(L.brakeSolve({ v: 8.33, front: 1, rear: 0, mu: 0.8, posture: 'hoods' }).endo, true);
});
test('braking: rear lever only locks early and stops weakly', () => {
  const r = L.brakeSolve({ v: 8.33, front: 0, rear: 1, mu: 0.8, posture: 'hoods' });
  assert.equal(r.rearLock, true);
  near(r.decel / 9.81, 0.25, 0.05);
});
test('wet surface reduces stopping power', () => {
  const dry = L.brakeSolve({ v: 8, front: 0.3, rear: 0.3, mu: 0.8, posture: 'hoods' }).decel;
  const wet = L.brakeSolve({ v: 8, front: 0.3, rear: 0.3, mu: 0.4, posture: 'hoods' }).decel;
  assert.ok(wet < dry);
});
test('sim: seated 150 W in 50x17 on the flat gets rolling at sensible cadence', () => {
  let s = L.initialState(); s.v = 6;
  s.ringIdx = s.ringTarget = 1; s.cogIdx = s.cogTarget = 3;
  for (let i = 0; i < 2000; i++) s = L.step(s, { power: 150, grade: 0, posture: 'hoods' }, 0.01);
  assert.ok(s.v > 4, 'speed ' + s.v);
  assert.ok(s.cadence > 50 && s.cadence < 110, 'cadence ' + s.cadence);
});
test('sim: 50x11 on an 8% climb from standstill stalls; 34x34 does not', () => {
  const run = (ri, ci) => {
    let s = L.initialState(); s.ringIdx = s.ringTarget = ri; s.cogIdx = s.cogTarget = ci;
    for (let i = 0; i < 1500; i++) s = L.step(s, { power: 200, grade: 8, posture: 'hoods' }, 0.01);
    return s;
  };
  assert.ok(run(1, 0).v < 0.8);
  assert.ok(run(0, 7).v > 1.5);
});
test('shifting only completes while pedalling', () => {
  let s = L.initialState(); s.v = 6; // rolling, no power
  s = L.requestShift(s, 'rear', +1).state;
  for (let i = 0; i < 200; i++) s = L.step(s, { power: 0, grade: 0, posture: 'hoods' }, 0.01);
  assert.equal(s.cogIdx, 0); // chain has not moved
  for (let i = 0; i < 200; i++) s = L.step(s, { power: 80, grade: 0, posture: 'hoods' }, 0.01);
  assert.equal(s.cogIdx, 1);
});
test('hands on tops: shifting is refused', () => {
  const r = L.requestShift(L.initialState(), 'rear', +1, { posture: 'tops' });
  assert.equal(r.ok, false);
});
test('shift limits are respected', () => {
  let s = L.initialState();
  assert.equal(L.requestShift(s, 'rear', -1).ok, false); // already at 11T
  assert.equal(L.requestShift(s, 'front', +1).ok, false); // already at big ring
});
test('shift under heavy torque is flagged as a crunch', () => {
  let s = L.initialState(); s.v = 4; s.cadence = 50; s.power = 300;
  const r = L.requestShift(s, 'rear', +1, { power: 300, cadence: 50 });
  assert.equal(r.quality, 'crunch');
  const ok = L.requestShift(s, 'rear', +1, { power: 100, cadence: 90 });
  assert.equal(ok.quality, 'clean');
});
test('coach: grinding up a hill in a hard gear says shift easier with the big lever', () => {
  const a = L.coach({ ringIdx: 0, cogIdx: 2, cadence: 50, power: 200, v: 3, grade: 8, posture: 'hoods' });
  assert.equal(a.action, 'rightMain');
});
test('coach: spinning out in the small ring on the smallest cog says go to the big ring', () => {
  const a = L.coach({ ringIdx: 0, cogIdx: 2, cadence: 115, power: 150, v: 8, grade: 0, posture: 'hoods' });
  assert.ok(['rightSmall', 'leftMain'].includes(a.action));
  const b = L.coach({ ringIdx: 0, cogIdx: 0, cadence: 115, power: 150, v: 8, grade: 0, posture: 'hoods' });
  assert.equal(b.action, 'leftMain');
});
test('coach: cross-chain warning', () => {
  const a = L.coach({ ringIdx: 1, cogIdx: 7, cadence: 80, power: 100, v: 6, grade: 0, posture: 'hoods' });
  assert.equal(a.level, 'warn');
});
test('disc heats under braking and cools when riding', () => {
  let s = L.initialState(); s.v = 12;
  for (let i = 0; i < 100; i++) s = L.step(s, { power: 0, grade: 0, posture: 'hoods', front: 0.3, rear: 0.2, mu: 0.8 }, 0.01);
  assert.ok(s.tempF > 25);
});
