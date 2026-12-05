export interface Origin { longitude: number; latitude: number; }
export function localPoint(coordinates: number[], origin: Origin): [number, number, number] { const rad=Math.PI/180; const x=(coordinates[0]-origin.longitude)*111320*Math.cos(origin.latitude*rad); const z=-(coordinates[1]-origin.latitude)*111320; return [x, Number.isFinite(coordinates[2])?coordinates[2]:0, z]; }
