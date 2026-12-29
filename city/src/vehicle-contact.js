// Auto.place applies the ground plane to the whole rig (YXZ), then places
// the hubs in that frame. Body springs belong to the body child only.
// wy and sus order: front +X, front -X, rear +X, rear -X. All lengths in m.
export function hubTravel(o, rig) {
  if (!rig) {
    o.sus?.fill(0);
    return;
  }
  const sus = o.sus ||= [0, 0, 0, 0];
  const cp = Math.cos(o.gp), y = cp * Math.cos(o.gr);
  const side = rig.x * cp * Math.sin(o.gr), slope = Math.sin(o.gp);
  // Keep the wheel centre one radius above its filtered contact. Only the
  // residual is local travel. Limit droop/compression on deep channels.
  const centre = o.gy + rig.r * (y - 1), limit = Math.min(.12, rig.r * .35);
  for (let i = 0; i < 4; i++) {
    const plane = centre + (i % 2 ? -side : side) + slope * (i < 2 ? rig.zf : rig.zr);
    sus[i] = Math.max(-limit, Math.min(limit, (o.wy[i] - plane) / y));
  }
}

// Scripted routes do not run the tyre solver. Ease out the last contact
// together with its plane, so taking the wheel again starts from that pose.
export function releaseContact(o, dt) {
  o.loadAx = 0;
  if (!o.wy || dt <= 0) return;
  const k = Math.exp(-14 * dt);
  let peak = 0;
  for (let i = 0; i < 4; i++) {
    o.wy[i] *= k;
    peak = Math.max(peak, Math.abs(o.wy[i]));
    if (o.sus) o.sus[i] *= k;
  }
  o.gy *= k; o.gp *= k; o.gr *= k;
  if (peak < .00001) {
    o.wy.fill(0); o.sus?.fill(0);
    o.gy = o.gp = o.gr = 0;
  }
}

// Ackermann steering, +x left, +z forward. Integrate each hub's own
// signed arc, not the entire odometer times the current steering ratio.
export function rollHubs(hubs, spec, steer, distance, suspension) {
  const lateral = Math.tan(steer);
  const offset = spec.x * lateral / (spec.zf - spec.zr);
  for (let i = 0; i < 4; i++) {
    const {h,q} = hubs[i], forward = 1 + (i % 2 ? offset : -offset);
    const side = i < 2 ? lateral : 0;
    h.rotation.y = Math.atan2(side, forward);
    q.rotation.x += distance * Math.sqrt(forward * forward + side * side) / spec.r;
    h.position.y = spec.r + (suspension?.[i] || 0);
  }
}
