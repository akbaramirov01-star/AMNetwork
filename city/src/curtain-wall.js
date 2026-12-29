// Relief above the shop signs only. Share the block mesh and the plaster layer.
// Pair the window bays, so even a 100 m frontage needs only ~100 triangles.
export function piers(M, p, q, bottom, top, bays, plain) {
  const dx = q[0] - p[0], dz = q[1] - p[1], length = Math.hypot(dx, dz);
  if (length < 10 || top - bottom < 2) return;
  const at = (x,d) => [p[0] + (dx*x + dz*d)/length, p[1] + (dz*x - dx*d)/length];
  const plaster = [plain, 1, 1, 3];
  const face = (a,b,w,t) => M.quad(a,b,bottom,top,0,w/3,0,(top-bottom)/3,plaster,t);
  for (let i = 2; i < bays; i += 2) {
    const x = length*i/bays, a = at(x-.26,.36), b = at(x+.26,.36);
    face(at(x-.26,0),a,.36,[.76,.66,.52]);
    face(a,b,.52,[1.32,1.21,1.02]);
    face(b,at(x+.26,0),.36,[.76,.66,.52]);
  }
}

// Flag 2: emerald curtain walls. Project the existing limestone atlas onto
// a virtual opposite street wall. No scene capture or additional sampler.
export const boulevard = `
if (vS.w > 1.5 && vS.w < 2.5) {
  vec2 pane = vQ * vS.yz;
  vec2 cell = fract(pane);
  float light = h1(floor(pane) + floor(vT.r * 83. + .5));
  vec3 ray = normalize(vP - cameraPosition);
  vec3 wall = inverseTransformDirection(normalize(vNormal), viewMatrix);
  float cosine = max(.16, abs(dot(wall, ray)));
  float across = 38. / cosine;
  float height = vP.y + across * ray.y;
  float along = dot(vP.xz + ray.xz * across, vec2(-wall.z,wall.x));
  float roof = 17. + 14. * h1(vec2(floor(along / 32.), 5.));
  float sky = smoothstep(roof-.7,roof+.7,height);
  vec3 stone = textureLod(tA,vec3(vec2(along,height)*.042,uOpposite),clamp(log2(max(1.,eye*.13)),1.6,5.)).rgb;
  vec3 horizon = mix(vec3(.52,.73,.88),vec3(.13,.4,.72),smoothstep(.12,.75,ray.y));
  vec3 reflection = mix(stone * vec3(.62,.86,.96), horizon, sky);
  float frame = smoothstep(.016,.04,min(cell.x,1.-cell.x));
  float glass = gK * frame;
  float glow = step(.6,light) * (.19 + .48 * cell.y) * (.45 + .55 * smoothstep(.02,.05,abs(cell.x-.5)));
  totalEmissiveRadiance += glass * (reflection * (.64-.38*cosine) * (1.-.89*uNight)
      + uNight * glow * vec3(1.,.65,.31));
  totalEmissiveRadiance += (1.-gK) * vec3(.26,.17,.072) * uNight * smoothstep(.74,.94,cell.y);
} else `;
