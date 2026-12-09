/* Van Rysel EDR AF (Shimano Claris 2x8, Tektro MD-C550 discs) - teaching model.
   Pure functions, no DOM. Simplifications are deliberate and listed in the app's "Model notes". */
(function (root) {
  'use strict';
  const G = 9.81;
  const BIKE = {
    name: 'Van Rysel EDR AF - Claris 8 Speed Disc',
    rings: [34, 50],                       // Prowheel 50/34T
    cogs: [11, 13, 15, 17, 20, 23, 28, 34], // Shimano HG50-8 11-34T
    circumference: 2.155,                  // 700x32C rolling circumference, metres
    crank: 0.170, bikeMass: 10.6, riderMass: 75, wheelbase: 1.0,
  };
  const POSTURE = { // x = CoG distance ahead of rear axle / wheelbase, h = CoG height (m), cda = drag area (m2)
    tops:     { x: 0.43, h: 1.05, cda: 0.38 },
    hoods:    { x: 0.44, h: 1.00, cda: 0.33 },
    drops:    { x: 0.47, h: 0.95, cda: 0.29 },
    standing: { x: 0.44, h: 1.15, cda: 0.42 },
  };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

  const gearRatio = (ring, cog) => ring / cog;
  const development = (ring, cog) => gearRatio(ring, cog) * BIKE.circumference;
  const speedKmh = (ring, cog, cad) => development(ring, cog) * cad * 60 / 1000;
  const cadenceFor = (ring, cog, kmh) => kmh * 1000 / 60 / development(ring, cog);

  // Small ring (idx 0) with the 2 smallest cogs, big ring (idx 1) with the 2 biggest cogs = cross-chained.
  function crossChain(ringIdx, cogIdx) {
    const last = BIKE.cogs.length - 1;
    if (ringIdx === 0 && cogIdx === 0) return 'severe';
    if (ringIdx === 0 && cogIdx === 1) return 'warn';
    if (ringIdx === 1 && cogIdx === last) return 'severe';
    if (ringIdx === 1 && cogIdx === last - 1) return 'warn';
    return 'none';
  }
  const chainEfficiency = (r, c) => ({ none: 1, warn: 0.985, severe: 0.965 }[crossChain(r, c)]);

  function cadenceEfficiency(cad, standing) {
    let e;
    if (cad < 40) e = 0.85;
    else if (cad < 60) e = lerp(0.85, 1, (cad - 40) / 20);
    else if (cad <= 100) e = 1;
    else if (cad < 130) e = lerp(1, 0.7, (cad - 100) / 30);
    else e = lerp(0.7, 0, (cad - 130) / 30);
    return e;
  }

  // Weight transfer: N_front = m(g x + a h / L), N_rear = m(g(1-x) - a h / L). Each wheel can brake with at most mu N.
  function brakeSolve({ v, front, rear, mu, posture, fadeF = 1, fadeR = 1 }) {
    const p = POSTURE[posture] || POSTURE.hoods, L = BIKE.wheelbase, FMAX = 0.8 * G;
    const lf = front * FMAX * fadeF, lr = rear * FMAX * fadeR;
    let a = 0, nf = G * p.x, nr = G * (1 - p.x), af = 0, ar = 0;
    for (let i = 0; i < 60; i++) {
      nf = Math.max(0, G * p.x + a * p.h / L);
      nr = Math.max(0, G * (1 - p.x) - a * p.h / L);
      af = Math.min(lf, mu * nf); ar = Math.min(lr, mu * nr);
      a = 0.5 * a + 0.5 * (af + ar);
    }
    return {
      decel: a, frontForcePerKg: af, rearForcePerKg: ar,
      frontLoad: nf / G, rearLoad: nr / G, // multiples of body weight
      frontLock: lf > mu * nf * 1.001 && lf > 0.05, rearLock: lr > mu * nr * 1.001 && lr > 0.05,
      endo: front > 0.05 && nr < 0.05 * G,
    };
  }

  const SHIFT_TORQUE = { rear: 45, front: 30 }; // N*m at the crank before a shift "crunches"
  const crankTorque = (power, cad) => (cad > 1 ? power / (cad * 2 * Math.PI / 60) : power > 0 ? 99 : 0);

  function initialState() {
    return {
      v: 0, cadence: 0, dist: 0, power: 0,
      ringIdx: 1, cogIdx: 0, ringTarget: 1, cogTarget: 0,
      timers: { front: 0, rear: 0 }, quality: { front: 'clean', rear: 'clean' },
      chainDropped: false, tempF: 25, tempR: 25, stress: 0,
      crankAngle: 0, wheelAngle: 0, stop: null, events: [], pedalling: false, lastBrake: null,
    };
  }

  function requestShift(s, which, dir, ctx = {}) {
    const posture = ctx.posture || 'hoods';
    if (posture === 'tops') return { ok: false, reason: 'tops', state: s };
    if (s.chainDropped) return { ok: false, reason: 'dropped', state: s };
    const key = which === 'front' ? 'ringTarget' : 'cogTarget';
    const max = (which === 'front' ? BIKE.rings.length : BIKE.cogs.length) - 1;
    const next = clamp(s[key] + dir, 0, max);
    if (next === s[key]) return { ok: false, reason: 'limit', state: s };
    const torque = crankTorque(ctx.power ?? s.power, ctx.cadence ?? s.cadence);
    const thr = SHIFT_TORQUE[which];
    const quality = torque > thr * 2 && which === 'front' ? 'heavy' : torque > thr ? 'crunch' : 'clean';
    const n = Object.assign({}, s, { [key]: next, timers: Object.assign({}, s.timers), quality: Object.assign({}, s.quality) });
    n.timers[which] = (which === 'front' ? 0.35 : 0.15) + (quality === 'clean' ? 0 : 0.45);
    n.quality[which] = quality;
    return { ok: true, quality, state: n };
  }

  function step(s0, inp, dt) {
    const s = Object.assign({}, s0, { timers: Object.assign({}, s0.timers), events: [] });
    const posture = inp.posture || 'hoods', p = POSTURE[posture] || POSTURE.hoods;
    const mass = BIKE.bikeMass + (inp.riderMass || BIKE.riderMass), mu = inp.mu ?? 0.8, rng = inp.rng || Math.random;
    const standing = posture === 'standing';
    const P = Math.max(0, inp.power || 0);
    const ring = BIKE.rings[s.ringIdx], cog = BIKE.cogs[s.cogIdx], ratio = ring / cog;
    const canDrive = P > 0 && !s.chainDropped;
    const cadWheel = s.v / (BIKE.circumference * ratio) * 60;

    // Chain follows the derailleur only while the crank turns.
    s.pedalling = canDrive;
    for (const which of ['rear', 'front']) {
      const idx = which === 'rear' ? 'cogIdx' : 'ringIdx', tgt = which === 'rear' ? 'cogTarget' : 'ringTarget';
      if (s[idx] === s[tgt]) continue;
      if (!canDrive) continue;
      s.timers[which] -= dt;
      if (s.timers[which] <= 0) {
        s[idx] += Math.sign(s[tgt] - s[idx]);
        s.timers[which] = which === 'rear' ? 0.12 : 0;
        if (s[idx] === s[tgt]) {
          const q = s.quality[which];
          s.events.push({ type: 'shiftDone', which, quality: q });
          if (q !== 'clean') s.stress += q === 'heavy' ? 3 : 1;
          if (which === 'front' && q === 'heavy' && rng() < 0.4) { s.chainDropped = true; s.events.push({ type: 'drop' }); }
        }
      }
    }

    const r2 = BIKE.rings[s.ringIdx], c2 = BIKE.cogs[s.cogIdx], ratio2 = r2 / c2;
    const eff = cadenceEfficiency(cadWheel, standing) * chainEfficiency(s.ringIdx, s.cogIdx);
    const rw = BIKE.circumference / (2 * Math.PI);
    const Fcap = (standing ? 130 : 85) / (ratio2 * rw);
    const Fdrive = canDrive && !s.chainDropped ? Math.min(P * eff / Math.max(s.v, 0.5), Fcap) : 0;

    const wet = mu < 0.6;
    const crr = wet ? 0.0075 : 0.006, th = Math.atan((inp.grade || 0) / 100);
    const Faero = 0.5 * 1.2 * p.cda * s.v * s.v;
    const Froll = s.v > 0.01 ? crr * mass * G * Math.cos(th) : 0;
    const Fgrade = mass * G * Math.sin(th);

    const fadeF = 1 - 0.5 * clamp((s.tempF - 200) / 250, 0, 1), fadeR = 1 - 0.5 * clamp((s.tempR - 200) / 250, 0, 1);
    const braking = (inp.front || 0) > 0.02 || (inp.rear || 0) > 0.02;
    const b = brakeSolve({ v: s.v, front: inp.front || 0, rear: inp.rear || 0, mu, posture, fadeF, fadeR });
    const Fbrake = s.v > 0.01 ? b.decel * mass : 0;
    s.lastBrake = braking ? b : null;

    const a = (Fdrive - Faero - Froll - Fgrade - Fbrake) / mass;
    const vNew = Math.max(0, s.v + a * dt);
    const vAvg = (s.v + vNew) / 2;
    s.v = vNew;

    // Disc temperatures: heat in = brake force * speed, cooling grows with airflow.
    const CTH = 125, Ta = 25;
    const qf = b.frontForcePerKg * mass * vAvg * 0.85, qr = b.rearForcePerKg * mass * vAvg * 0.85;
    const cool = 1.2 + 1.4 * vAvg;
    s.tempF += ((s.v > 0 ? qf : 0) - cool * (s.tempF - Ta)) / CTH * dt;
    s.tempR += ((s.v > 0 ? qr : 0) - cool * (s.tempR - Ta)) / CTH * dt;

    s.power = canDrive ? P : 0;
    s.cadence = canDrive ? s.v / (BIKE.circumference * ratio2) * 60 : 0;
    s.dist += s.v * dt;
    s.wheelAngle += s.v / rw * dt;
    s.crankAngle += (canDrive ? Math.max(s.cadence, P > 0 && s.v < 0.3 ? 8 : 0) : 0) * 2 * Math.PI / 60 * dt;

    if (braking && b.frontLock && s.v > 1) s.events.push({ type: 'lock', wheel: 'front' });
    if (braking && b.rearLock && s.v > 1 && (inp.rear || 0) > 0.05) s.events.push({ type: 'lock', wheel: 'rear' });
    if (b.endo && s.v > 1) s.events.push({ type: 'endo' });

    // Stop-distance tracker
    if (braking && s.v > 0.5 && !s.stop) s.stop = { v0: s.v, d: 0, peak: 0, lock: false, endo: false };
    if (s.stop) {
      if (!braking) s.stop = null;
      else {
        s.stop = Object.assign({}, s.stop, { d: s.stop.d + vAvg * dt, peak: Math.max(s.stop.peak, b.decel) });
        if (b.frontLock || b.rearLock) s.stop.lock = true;
        if (b.endo) s.stop.endo = true;
        if (s.v <= 0.05) { s.events.push(Object.assign({ type: 'stop' }, s.stop)); s.stop = null; }
      }
    }
    return s;
  }

  // One prioritised recommendation. action = which control to use.
  function coach(c) {
    const { ringIdx, cogIdx, cadence, power, v, grade = 0, posture = 'hoods', front = 0, rear = 0, chainDropped, wet } = c;
    const last = BIKE.cogs.length - 1, big = ringIdx === 1;
    const out = (level, headline, body, action = null) => ({ level, headline, body, action });
    let r;
    if (chainDropped) r = out('alert', 'Chain dropped off the chainring', 'You shifted the front derailleur under heavy pedal force. Stop pedalling, then press "Put chain back on". Next time ease off the pedals for a moment during a front shift.', 'rechain');
    else if ((front > 0.05 || rear > 0.05) && v > 2)
      r = out('tip', 'Braking: use both levers', `Squeeze both, with most of the force on the front: braking shifts weight forward, so the front tyre grips more and the rear grips less.${wet ? ' It is wet: brake earlier and gentler.' : ''} Look for the rear-wheel-lift and lock-up indicators.`, 'brake');
    else if (v < 0.3 && power === 0) r = out('tip', 'Getting started', big ? 'You are on the big ring. Shift to the small ring (left small lever) and pick a middle cog, around 17T to 23T, so the first pedal strokes are easy. Then set some power and go.' : 'Pick a middle cog (17T to 23T) and set around 100 W of power to roll away. Starting in a gear that is too hard makes you wobble or stall.', big ? 'leftSmall' : null);
    else if (v < 0.5 && power > 0 && (big || cogIdx < 4) && grade > 2) r = out('warn', 'Stalled: gear too hard for the start', 'At low speed the pedals need a lot of force in a hard gear. Shift to a bigger cog (right big lever) or the small ring until the bike gets moving.', big ? 'leftSmall' : 'rightMain');
    else if (crossChain(ringIdx, cogIdx) !== 'none') {
      const small = ringIdx === 0;
      r = out('warn', 'Cross-chained: ' + (small ? 'small ring + small cog' : 'big ring + big cog'), small ? 'The chain runs at a steep angle: it rubs the front derailleur, wears faster and wastes a little energy. Shift to the big ring (left big lever), then shift the rear 2 to 3 cogs easier (right big lever) to keep your speed.' : 'The chain runs at a steep angle. Shift to the small ring (left small lever), then shift the rear 2 to 3 cogs harder (right small lever) to keep the same effort.', small ? 'leftMain' : 'leftSmall');
    }
    else if (power > 0 && cadence > 105) {
      if (cogIdx > 1 || (big && cogIdx > 0)) r = out('tip', 'Spinning too fast: shift harder', `Cadence is ${Math.round(cadence)} rpm. Press the small lever on the right to move to a smaller cog; each click makes the gear harder. Aim for 75 to 95 rpm.`, 'rightSmall');
      else if (!big) r = out('tip', 'Out of gears in the small ring', 'Shift up to the big ring with the left big lever (ease the pedal pressure a moment), then click the rear 2 to 3 cogs easier with the right big lever so the effort stays smooth.', 'leftMain');
      else r = out('ok', 'Top gear: 50x11', 'You have run out of gears. Tuck into the drops to cut drag, or just coast and enjoy the speed.', null);
    }
    else if (power > 0 && v > 0.5 && cadence < 65) {
      if (cogIdx < last && !(big && cogIdx >= 4)) r = out('tip', 'Grinding: shift easier', `Cadence is only ${Math.round(cadence)} rpm. Press the big right lever (sweep it inward) to move to a bigger cog. Shift before it feels hard, not after. Low cadence with high force strains the knees.`, 'rightMain');
      else if (big) r = out('tip', 'Drop to the small ring', 'You are on the big ring and already in a big cog. Shift to the small ring (left small lever), then move the rear 2 to 3 cogs harder with the right small lever.', 'leftSmall');
      else r = out('tip', 'Easiest gear reached: 34x34', 'No easier gear left. Try standing (key 4) to use body weight, or lower the power and accept a slower speed.', null);
    }
    else if (grade >= 5 && big && power > 0) r = out('tip', 'Climb ahead: get off the big ring early', 'Front shifts need light pedal force. Do them before the climb bites, then use the rear to fine-tune cadence.', 'leftSmall');
    else if (power === 0 && v > 1) r = out('tip', 'Coasting', 'The freewheel lets the wheel spin without turning the pedals, so the chain is not moving. Gear changes will wait until you pedal again. If you plan to shift, pedal softly first.', null);
    else if (cadence >= 75 && cadence <= 100) r = out('ok', 'In the sweet spot', `${Math.round(cadence)} rpm is efficient and kind to your knees. Keep it between 75 and 95 rpm and shift to hold it as speed or slope changes.`, null);
    else r = out('ok', 'Ride and shift', 'Aim for 75 to 95 rpm. Change the power or the slope to feel when you need to shift.', null);
    if (posture === 'tops' && r.action && /^(left|right|brake)/.test(r.action)) { r.body = 'Your hands are on the tops, which is out of reach of the levers. Move to the hoods (key 2) first. ' + r.body; r.action = 'hoods'; }
    return r;
  }

  const api = { BIKE, POSTURE, gearRatio, development, speedKmh, cadenceFor, crossChain, chainEfficiency, cadenceEfficiency, brakeSolve, initialState, requestShift, step, coach, crankTorque, SHIFT_TORQUE, clamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BikeLogic = api;
})(typeof self !== 'undefined' ? self : this);
