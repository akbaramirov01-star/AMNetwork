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
