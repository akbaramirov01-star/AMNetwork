// Grand body in metres. One continuous profile across the movable panels.
// Changing only height preserves the tyre track, wheelbase and plan footprint.
const ramp = (a,b,x) => {
  const t = Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
export function rise(x,y,z) {
  const u = Math.abs(x);
  // Lower nose between the arches, two raised creases flowing into the wings.
  if (z > 1.21) {
    const ridge = Math.max(0,1-Math.abs(u-(.61-.125*(z-1.21)))/.235);
    return ramp(.52,.86,y)*ramp(1.21,2.47,z)*
      (-.127 + .093*ramp(.25,.89,u) + .021*ridge*ridge*(3-2*ridge));
  }
  const rear = ramp(.16,1.36,-z);
  const roof = -.128*rear*ramp(1.01,1.42,y);
  const deck = ramp(1.63,2.39,-z)*ramp(.65,1.04,y);
  const haunch = ramp(.66,.87,u)*ramp(.72,.96,y)*(1-ramp(1,1.38,y));
  return roof + deck*(.097-.048*ramp(.47,.9,u)) + .052*haunch*rear;
}
