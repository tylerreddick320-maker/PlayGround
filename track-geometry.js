import * as THREE from 'three';

// Hand-authored centerlines are illustrative simulation geometry, not survey data.
export const TRACK_GEOMETRY = {
  DAYTONA: {
    id: 'DAYTONA', type: 'superspeedway', width: 34, lengthMiles: 2.5,
    sourceNote: 'Daytona-inspired tri-oval; centerline dimensions are illustrative, not survey data.',
    startFinish: { progress: 0, straight: 'frontstretch' }, pitLane: { start: .865, end: .985, offset: 22 },
    waypoints: [
      [-58, .0, 25], [-33, .1, 27], [-8, .2, 27], [12, .35, 26], [29, .55, 23], [45, .75, 17],
      [54, .85, 7], [55, .75, -7], [48, .45, -19], [35, .15, -26], [12, .0, -29], [-15, -.1, -29],
      [-39, .0, -27], [-55, .2, -21], [-62, .5, -11], [-63, .7, 4], [-59, .6, 17]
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
    elevations: 'Nearly level oval with subtle longitudinal undulation and progressive banking.'
  },
  BRISTOL: {
    id: 'BRISTOL', type: 'short', width: 34, lengthMiles: .533,
    sourceNote: 'Bristol-inspired compact concrete stadium oval; illustrative centerline, not survey data.',
    startFinish: { progress: 0, straight: 'frontstretch' }, pitLane: { start: .87, end: .985, offset: 22 },
    waypoints: [
      [-19, 0, 14], [-7, 0, 14], [7, 0, 14], [18, 0, 12], [23, 0, 7], [24, 0, 0],
      [22, 0, -8], [17, 0, -13], [7, 0, -14], [-7, 0, -14], [-18, 0, -12], [-23, 0, -7],
      [-24, 0, 0], [-22, 0, 8], [-18, 0, 12]
    ],
    corners: [
      { name: 'Turns 1–2', start: .19, end: .48, direction: 'left', radius: 10, bank: 28 },
      { name: 'Turns 3–4', start: .69, end: .98, direction: 'left', radius: 10, bank: 28 }
    ],
    straights: [{ name: 'Backstretch', start: .50, end: .68, length: 'short' }, { name: 'Frontstretch', start: 0, end: .18, length: 'short' }],
    elevations: 'Steep, continuous stadium banking; level infield.'
  },
  'WATKINS GLEN': {
    id: 'WATKINS GLEN', type: 'road', width: 34, lengthMiles: 2.45,
    sourceNote: 'Watkins Glen-inspired road-course sequence; illustrative elevations and dimensions.',
    startFinish: { progress: 0, straight: 'frontstretch' }, pitLane: { start: .945, end: .045, offset: 22 },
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
    straights: [{ name: 'Frontstretch', start: .91, end: .09, length: 'medium' }, { name: 'Back straight', start: .27, end: .30, length: 'short' }],
    elevations: 'Rolling Esses and downhill approach to the inner loop; elevation follows waypoint heights.'
  }
};

function fallbackSpec(track = {}) {
  const type = track.type || 'superspeedway';
  const shape = track.shape || 'oval';
  const rx = type === 'short' ? 30 : type === 'intermediate' ? 48 : type === 'superspeedway' ? 57 : 42;
  const rz = type === 'short' ? 23 : type === 'intermediate' ? 31 : type === 'superspeedway' ? 34 : 29;
  const roadPoints = [[-40,-28],[8,-34],[32,-27],[40,-10],[32,-2],[20,0],[27,18],[9,31],[-8,25],[-12,13],[-31,15],[-40,1],[-26,-7],[-30,-20]];
  const waypoints = Array.from({ length: 48 }, (_, i) => {
    const a = i / 48 * Math.PI * 2;
    if (shape === 'road') {
      const f = i / 48 * roadPoints.length, k = Math.floor(f), t = f - k;
      const p0 = roadPoints[(k - 1 + roadPoints.length) % roadPoints.length], p1 = roadPoints[k % roadPoints.length];
      const p2 = roadPoints[(k + 1) % roadPoints.length], p3 = roadPoints[(k + 2) % roadPoints.length];
      const cat = (n) => .5 * (2*p1[n] + (-p0[n]+p2[n])*t + (2*p0[n]-5*p1[n]+4*p2[n]-p3[n])*t*t + (-p0[n]+3*p1[n]-3*p2[n]+p3[n])*t*t*t);
      return [cat(0), 0, cat(1)];
    }
    if (shape === 'tri') return [rx*1.08*Math.cos(a)+8*Math.cos(2*a), 0, rz*1.03*Math.sin(a)+3*Math.sin(2*a)];
    if (shape === 'quad') return [rx*Math.cos(a), 0, rz*Math.sin(a)*(.82+.18*Math.cos(4*a))];
    if (shape === 'egg') return [rx*(1+.12*Math.cos(a))*Math.cos(a), 0, rz*Math.sin(a)];
    if (shape === 'street') return [40*Math.cos(a)+7*Math.cos(3*a), 0, 31*Math.sin(a)+4*Math.sin(2*a)];
    return [rx*Math.cos(a), 0, rz*Math.sin(a)];
  });
  const bank = type === 'road' ? 0 : (track.bank || (type === 'short' ? 18 : 20));
  return {
    id: track.short || track.id || track.name || 'CUSTOM', type, width: 34, lengthMiles: track.length || 1,
    waypoints, startFinish: { progress: 0 }, pitLane: { start: .87, end: .985, offset: 22 },
    corners: bank ? [
      { name: 'Turns 1–2', start: .18, end: .43, direction: 'left', bank },
      { name: 'Turns 3–4', start: .58, end: .83, direction: 'left', bank }
    ] : [], straights: [], elevations: 'Generated centerline with smooth elevation and banking.'
  };
}

function inSpan(t, start, end) { return start <= end ? t >= start && t <= end : t >= start || t <= end; }

export function geometryForTrack(track) {
  const key = track?.short || track?.id || track?.name;
  const source = TRACK_GEOMETRY[key] || fallbackSpec(track);
  const spec = { ...source, width: Math.max(source.width || 24, 34), carHalfWidth: 1.25, apronWidth: 4 };
  spec.wallOffset = spec.width / 2 + spec.apronWidth;
  spec.racingLimit = spec.width / 2 - spec.carHalfWidth;
  const points = spec.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', .18);
  curve.arcLengthDivisions = 4000;
  curve.updateArcLengths();
  const length = curve.getLength();
  const bankBlendAt = (progress) => {
    const t = ((progress % 1) + 1) % 1, transition = .035;
    let active = null, blend = 0;
    for (const corner of spec.corners || []) {
      const span = (corner.end - corner.start + 1) % 1;
      const along = (t - corner.start + 1) % 1;
      if (along > span) continue;
      const edge = Math.min(1, along / transition, (span - along) / transition);
      const weight = edge * edge * (3 - 2 * edge);
      if (weight > blend) { active = corner; blend = weight; }
    }
    return { corner: active, blend };
  };
  const bankAt = (progress) => bankBlendAt(progress).corner;
  const sampleFrame = (progress, offset = 0) => {
    const t = ((progress % 1) + 1) % 1;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const groundTangent = tangent.clone().setY(0).normalize();
    // Side is the vehicle's right axis, making [side, normal, forward] right-handed.
    const side = new THREE.Vector3(groundTangent.z, 0, -groundTangent.x).normalize();
    const { corner, blend } = bankBlendAt(t);
    const bank = corner ? THREE.MathUtils.degToRad(corner.bank) * (corner.direction === 'left' ? 1 : -1) * blend : 0;
    const surfaceNormal = side.clone().multiplyScalar(Math.sin(bank)).add(new THREE.Vector3(0, Math.cos(bank), 0)).normalize();
    const surfaceSide = side.clone().multiplyScalar(Math.cos(bank)).add(new THREE.Vector3(0, Math.sin(bank), 0)).normalize();
    const position = center.clone().addScaledVector(surfaceSide, offset);
    const delta = Math.max(.02, length * .00008);
    const before = curve.getPointAt(normalizeProgress(t - delta / length));
    const after = curve.getPointAt(normalizeProgress(t + delta / length));
    const a = after.clone().sub(center), b = center.clone().sub(before);
    const cross = a.x*b.z - a.z*b.x;
    const curvature = Math.abs(cross) / Math.max(1e-8, a.length() * b.length() * a.clone().add(b).length());
    return { position, center, tangent, forward: tangent, groundTangent, lateral: surfaceSide, side: surfaceSide, surfaceNormal, bank, bankBlend: blend, corner, curvature, progress: t, distance: t * length, width: spec.width };
  };
  const pointAt = (progress, offset = 0) => sampleFrame(progress, offset).position;
  const getTrackSample = (distance, offset = 0) => sampleFrame(normalizeProgress(distance / length), offset);
  const createRibbonGeometry = (width, offset = 0, from = 0, to = 1, yOffset = 0, segments = 900) => {
    const positions = [], uvs = [], indices = [];
    const span = to < from ? to + 1 - from : to - from;
    const rows = Math.max(2, Math.ceil(segments * span));
    for (let i = 0; i <= rows; i++) {
      const t = normalizeProgress(from + span * i / rows);
      const left = sampleFrame(t, offset - width / 2).position;
      const right = sampleFrame(t, offset + width / 2).position;
      left.y += yOffset; right.y += yOffset;
      positions.push(left.x,left.y,left.z,right.x,right.y,right.z);
      const distance = span * length * i / rows;
      uvs.push(0,distance/8,1,distance/8);
      if (i < rows) { const k = i*2; indices.push(k,k+2,k+1,k+1,k+2,k+3); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  };
  spec.curve = curve;
  return { spec, curve, pointAt, sampleFrame, getTrackSample, bankAt, bankBlendAt, createRibbonGeometry, length };
}

export function previewPoints(track) {
  const spec = TRACK_GEOMETRY[track?.short || track?.id || track?.name];
  return spec?.waypoints.map(([x, , z]) => [x, z]) || [];
}
