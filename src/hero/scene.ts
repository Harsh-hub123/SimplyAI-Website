/** Deterministic, renderer-independent geometry. Coordinates are in a 1000 × 700 artboard. */
export type Point = [number, number, number];
export type Color = [number, number, number];
export const SCENE = { seed: 2718, width: 1000, height: 700, stableTime: 8 } as const;
export const palette = { forest: '#075638', sage: '#89ae98', ochre: '#c19448', ivory: '#faf7f0' };
export interface Surface { id: number; color: Color; opacity: number; rows: number; columns: number; }
export const surfaces: Surface[] = [
  { id: 0, color: [0.72, 0.48, 0.19], opacity: 0.43, rows: 96, columns: 28 },
  { id: 1, color: [0.035, 0.34, 0.29], opacity: 0.94, rows: 128, columns: 52 },
  { id: 2, color: [0.29, 0.48, 0.35], opacity: 0.72, rows: 108, columns: 35 },
  { id: 3, color: [0.78, 0.40, 0.13], opacity: 0.70, rows: 82, columns: 25 }
];

export function surfacePoint(id: number, u: number, v: number, time: number): Point {
  const e = Math.sin(Math.PI * u);
  const taper = Math.pow(Math.max(0,e),.45);
  const breath = Math.sin(time * 0.24 + u * 5 + v * 1.2) * e;
  if (id === 0) return [
    145 + u * 710 + Math.sin(v * 2) * 18 * e,
    389 - 110 * Math.exp(-Math.pow((u-.38)*4.4,2)) + 72*Math.exp(-Math.pow((u-.71)*5,2)) + v*(28+45*e)*taper + breath*5,
    -85 + 30 * Math.sin(u * 5) + v * 24
  ];
  if (id === 1) return [
    135 + u * 705 + 30 * Math.sin(v * 2 + u * 3) * e,
    350 - 152*Math.exp(-Math.pow((u-.39)*5.5,2)) - 63*Math.exp(-Math.pow((u-.78)*8,2)) + 55*Math.exp(-Math.pow((u-.62)*8,2)) + v*(42+70*e)*taper + 22*Math.sin(v*2.1+u*5)*e + breath*6,
    18 + v * 62 + 48 * Math.sin(v * 2 + u * 5) * e
  ];
  if(id===2) return [
    170 + u * 660 + 25 * Math.sin(v * 2.5) * e,
    449 - 76*Math.exp(-Math.pow((u-.70)*6,2)) + 36*Math.exp(-Math.pow((u-.38)*6,2)) + v*(22+51*e)*taper - 20*Math.sin(u*3.7+v*2)*e + breath*4,
    95 + v * 25 + 24 * Math.sin(u * 5 + v)
  ];
  return [
    125+u*650+v*20*e,
    424-87*Math.exp(-Math.pow((u-.25)*6,2))+v*(12+43*e)*taper*Math.pow(1-u,.4)+22*Math.sin(u*7+v*2)*e+breath*4,
    160+v*35-70*u
  ];
}

export function trajectory(u: number, time: number, id = 0): Point {
  if (id === 0) {
    const p = surfacePoint(3, u, 0.28, time);
    return [p[0], p[1] - 2, p[2] + 3];
  }
  return [115 + u * 780, 445 - 268 * Math.sin(Math.PI * u) + 32 * Math.sin(u * 7), -40];
}

export const networkNodes: Point[] = [
  [650, 177, 110], [681, 193, 110], [712, 173, 110], [733, 211, 110],
  [691, 229, 110], [654, 219, 110], [723, 251, 110], [755, 238, 110]
];
export const networkEdges = [[0,1],[0,5],[1,2],[1,4],[1,5],[2,3],[3,4],[3,7],[4,5],[4,6],[6,7]] as const;
export const labels = [
  { text: 'Mathematics', anchor: [298, 366, 90] as Point, x: 70, y: 45, side: 'left' },
  { text: 'Data Representation', anchor: [521, 256, 120] as Point, x: 325, y: 25, side: 'left' },
  { text: 'Model', anchor: [712, 173, 110] as Point, x: 788, y: 118, side: 'right' },
  { text: 'Loss', anchor: [604, 300, 125] as Point, x: 830, y: 265, side: 'right' },
  { text: 'Gradient', anchor: [715, 368, 130] as Point, x: 825, y: 500, side: 'right' },
  { text: 'Optimization', anchor: [601, 430, 140] as Point, x: 590, y: 576, side: 'right' }
] as const;

export function noise(n: number): number { const x = Math.sin(n * 127.1 + SCENE.seed) * 43758.5453; return x - Math.floor(x); }
export function projection(width: number, height: number) {
  const compact = width < 600;
  const scale = compact ? width / 760 : Math.min(width / 1000, height / 660);
  return { scale, x: compact ? -120*scale : (width - 1000 * scale) / 2, y: compact ? (height-700*scale)/2+8 : (height - 700 * scale) / 2, compact };
}

export function sampleSurface(surface: Surface, time: number, detail = 1) {
  const rows = Math.round(surface.rows * detail), cols = Math.round(surface.columns * detail);
  const points: Point[] = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) points.push(surfacePoint(surface.id, i / rows, j / cols * 2 - 1, time));
  return { points, rows, cols };
}
