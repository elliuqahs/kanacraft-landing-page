/** 2:1 isometric. 1 tile = 16 world units = 32×16 px diamond. */
export const TILE = 16;
export const iso = (x: number, y: number, z = 0): [number, number] => [x - y, (x + y) / 2 - z];
export const tileToScreen = (tx: number, ty: number): [number, number] => iso(tx * TILE, ty * TILE);
/** screen (art px) → fractional tile coords on the floor plane */
export const screenToTile = (sx: number, sy: number): [number, number] => { const x = sy + sx / 2, y = sy - sx / 2; return [x / TILE, y / TILE]; };
