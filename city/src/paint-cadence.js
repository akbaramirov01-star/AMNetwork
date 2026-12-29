// Keep the existing four-frame eco budget. A rear view gets priority, but
// even repeated camera changes can delay a paint tick by only one frame.
export function paintDue(s) {
  if (s.paintPending || !s.eco) {
    s.paintPending = false;
    return true;
  }
  if (s.fr % 4) return false;
  s.paintPending = s.mirrorFrame === s.fr;
  return !s.paintPending;
}

// Standard quality normally captures one cube face every other frame.
// Shift the phase away from near shadows and rear views. Two adjacent busy
// frames are possible, but camera toggles must never starve a pending face.
export function faceDue(probe, s) {
  const tick = ++probe.n;
  if (s.high || s.eco || !s.wheels) {
    probe.waitFaces = 0;
    return s.high || !(tick % 2);
  }
  if (!probe.waitFaces && tick % 2) return false;
  if ((s.shadowFrame === s.fr || s.mirrorFrame === s.fr) && (probe.waitFaces || 0) < 2) {
    probe.waitFaces = (probe.waitFaces || 0) + 1;
    return false;
  }
  probe.waitFaces = 0;
  probe.n = 0;
  return true;
}
