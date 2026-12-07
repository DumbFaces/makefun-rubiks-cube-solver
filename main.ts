// A verified two-phase solver adapted from make.fun kit's MIT-licensed cubejs reference tables.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve as solveCube } from './twophase.mjs';
const I=process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O=process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for(const id of readdirSync(I).sort()){
 const cube=Cube.fromFacelets(readFileSync(join(I,id,'cube.txt'),'utf8').trim());
 if(cube===null) throw new Error(`${id}/cube.txt names no cube`);
 const result=solveCube(cube,{maxLength:22,first:true});
 const moves=result.moves ?? [];
 mkdirSync(join(O,id),{recursive:true});
 writeFileSync(join(O,id,'solution.txt'),moves.map(moveName).join(' ')+'\n');
}
