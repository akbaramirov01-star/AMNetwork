// Pedestrians stay within ~100 m of the player. A 2 m figure at this
// distance projects below two pixels even at the top of the fly-in.
// Keep navigation, avoidance and animation clocks running while hidden.
export function distantCrowd(street) {
  if (!street.aloft) return false;
  const {position:c, fov} = street.cam;
  const focal = street.r.domElement.height / (2 * Math.tan(fov * Math.PI / 360));
  return Math.hypot(c.x-street.p.x, c.y, c.z-street.p.z) > Math.max(800, focal + 120);
}
