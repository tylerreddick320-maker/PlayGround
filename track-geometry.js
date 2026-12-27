import * as THREE from 'three';

// Fictionalized, hand-authored centerlines for the first geometry-validation venues.
// Lengths and banking are venue references; coordinates are simulation-space units.
export const TRACK_GEOMETRY = {
  DAYTONA: {
    id: 'DAYTONA', type: 'superspeedway', width: 24, lengthMiles: 2.5,
    sourceNote: 'Daytona-inspired tri-oval; centerline dimensions are illustrative, not survey data.',
    startFinish: { progress: 0, straight: 'frontstretch' }, pitLane: { start: .865, end: .985, offset: 17 },
    waypoints: [
      [-58, 0, 25], [-33, 0, 27], [-8, 0, 27], [12, 0, 26], [29, 0, 23], [45, 0, 17],
      [54, 0, 7], [55, 0, -7], [48, 0, -19], [35, 0, -26], [12, 0, -29], [-15, 0, -29],
      [-39, 0, -27], [-55, 0, -21], [-62, 0, -11], [-63, 0, 4], [-59, 0, 17]
    ],
    corners: [
      { name: 'Turns 1–2', start: .20, end: .39, direction: 'left', radius: 27, bank: 31 },
      { name: 'Tri-oval kink', start: .40, end: .51, direction: 'left', radius: 72, bank: 18 },
      { name: 'Turns 3–4', start: .57, end: .77, direction: 'left', radius: 28, bank: 31 },
      { name: 'Frontstretch dogleg', start: .78, end: .94, direction: 'left', radius: 65, bank: 18 }
    ],
    straights: [
      { name: 'Backstretch', start: .43, end: .55, length: 'long' },
      { name: 'Frontstretch', start: .96, end: .18, length: 'long, tri-oval kink' }
    ],
    elevations: 'Nearly level oval; slight apron-to-banking transition.'
  },
  BRISTOL: {
    id: 'BRISTOL', type: 'short', width: 18, lengthMiles: .533,
    sourceNote: 'Bristol-inspired compact concrete stadium oval; illustrative centerline, not survey data.',
    startFinish: { progress: 0, straight: 'frontstretch' }, pitLane: { start: .87, end: .985, offset: 13 },
    waypoints: [
      [-19, 0, 14], [-7, 0, 14], [7, 0, 14], [18, 0, 12], [23, 0, 7], [24, 0, 0],
      [22, 0, -8], [17, 0, -13], [7, 0, -14], [-7, 0, -14], [-18, 0, -12], [-23, 0, -7],
      [-24, 0, 0], [-22, 0, 8], [-18, 0, 12]
    ],
    corners: [
      { name: 'Turns 1–2', start: .19, end: .48, direction: 'left', radius: 10, bank: 28 },
      { name: 'Turns 3–4', start: .69, end: .98, direction: 'left', radius: 10, bank: 28 }
    ],
    straights: [
      { name: 'Backstretch', start: .50, end: .68, length: 'short' },
      { name: 'Frontstretch', start: 0, end: .18, length: 'short' }
    ],
    elevations: 'Steep, continuous stadium banking; level infield.'
  },
  'WATKINS GLEN': {
    id: 'WATKINS GLEN', type: 'road', width: 19, lengthMiles: 2.45,
    sourceNote: 'Watkins Glen-inspired road-course sequence; illustrative elevations and dimensions.',
    startFinish: { progress: 0, straight: 'frontstretch' }, pitLane: { start: .945, end: .045, offset: 14 },
    waypoints: [
      [-39, 0, 23], [-17, 0, 23], [4, 0, 23], [25, 0, 23], [37, 1, 20], [42, 2, 14],
      [42, 3, 7], [37, 4, 2], [30, 4, -2], [26, 3, -10], [22, 2, -20], [16, 1, -27],
      [7, 0, -29], [-2, 0, -25], [-8, 0, -18], [-8, 0, -10], [-12, 0, -5], [-22, 0, -5],
      [-29, 1, -1], [-32, 3, 6], [-31, 4, 13], [-25, 3, 18], [-17, 1, 19], [-13, 0, 14],
      [-15, 0, 7], [-22, 0, 2], [-31, 0, 5], [-38, 0, 12], [-41, 0, 19]
    ],
    corners: [
      { name: 'Turn 1', start: .10, end: .16, direction: 'left', radius: 12, bank: 8 },
      { name: 'Esses', start: .18, end: .28, direction: 'right', radius: 11, bank: 5 },
      { name: 'Outer loop', start: .30, end: .43, direction: 'right', radius: 14, bank: 6 },
      { name: 'Inner loop / chicane', start: .44, end: .56, direction: 'left', radius: 7, bank: 3 },
      { name: 'Toe', start: .58, end: .67, direction: 'left', radius: 9, bank: 5 },
      { name: 'Heel', start: .68, end: .77, direction: 'right', radius: 8, bank: 4 },
      { name: 'Carousel', start: .79, end: .90, direction: 'left', radius: 17, bank: 7 }
    ],
    straights: [
      { name: 'Frontstretch', start: .91, end: .09, length: 'medium' },
      { name: 'Back straight', start: .27, end: .30, length: 'short' }
    ],
    elevations: 'Rolling Esses and downhill approach to the inner loop; elevation follows waypoint heights.'
  }
};

export function geometryForTrack(track) {
  const key = track?.short || track?.id || track?.name;
  const spec = TRACK_GEOMETRY[key];
  if (!spec) return null;
  const points = spec.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', .18);
  curve.arcLengthDivisions = 2400;
  curve.updateArcLengths();
  const bankAt = (progress) => {
    const t = ((progress % 1) + 1) % 1;
    return spec.corners.find(c => c.start <= c.end ? t >= c.start && t <= c.end : t >= c.start || t <= c.end) || null;
  };
  const bankBlendAt = (progress) => {
    const t = ((progress % 1) + 1) % 1, transition = .035;
    let active = null, blend = 0;
    for (const corner of spec.corners) {
      const span = (corner.end - corner.start + 1) % 1;
      const along = (t - corner.start + 1) % 1;
      if (along > span) continue;
      const edge = Math.min(1, along / transition, (span - along) / transition);
      const weight = edge * edge * (3 - 2 * edge);
      if (weight > blend) { active = corner; blend = weight; }
    }
    return { corner: active, blend };
  };
  const pointAt = (progress, offset = 0) => sampleFrame(progress, offset).position;
  const sampleFrame = (progress, offset = 0) => {
    const t = ((progress % 1) + 1) % 1;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    tangent.normalize();

    // A full tangent/lateral/surface frame makes every consumer use the same plane.
    const groundTangent = tangent.clone().setY(0).normalize();
    const lateral = new THREE.Vector3(-groundTangent.z, 0, groundTangent.x).normalize();
    const { corner, blend } = bankBlendAt(t);
    const bank = corner ? THREE.MathUtils.degToRad(corner.bank) * (corner.direction === 'left' ? 1 : -1) * blend : 0;

    // Rotate the inward/up lateral vector through the tangent; positive banking
    // lifts the outside of an oval while preserving the centerline height.
    const surfaceNormal = lateral.clone().multiplyScalar(-Math.sin(bank)).add(new THREE.Vector3(0, Math.cos(bank), 0)).normalize();
    const position = center.clone().addScaledVector(lateral, offset);
    position.y += offset * Math.sin(bank);

    const before = curve.getPointAt((t - .0005 + 1) % 1);
    const after = curve.getPointAt((t + .0005) % 1);
    const chord = after.clone().sub(before).setY(0);
    const curvature = chord.lengthSq() > 1e-8 ? Math.abs(tangent.x * chord.z - tangent.z * chord.x) / Math.max(.001, chord.lengthSq()) : 0;

    return { position, tangent, groundTangent, lateral, surfaceNormal, bank, bankBlend: blend, corner, curvature };
  };

  // Vehicle-aware width. 42 stock cars need a broad, 3+ lane racing surface.
  spec.width = Math.max(spec.width || 24, 34);
  spec.carHalfWidth = 1.25;
  spec.apronWidth = 4;
  spec.wallOffset = spec.width / 2 + spec.apronWidth;
  spec.racingLimit = spec.width / 2 - spec.carHalfWidth;
  spec.curve = curve;
  return { spec, curve, pointAt, sampleFrame, bankAt, bankBlendAt, length: curve.getLength() };
}

export function previewPoints(track) {
  const spec = TRACK_GEOMETRY[track?.short || track?.id || track?.name];
  return spec?.waypoints.map(([x, , z]) => [x, z]) || [];
}
