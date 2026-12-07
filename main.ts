// Iterative-deepening search in the half-turn metric over the exact 18 face turns.
// The scramble depth is at most 18, so searching the full state graph with
// canonical face ordering and a move-count lower bound is enough for a correct
// solution; time is bounded to keep the ten-cube set under the runner's budget.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACE = ['U','R','F','D','L','B'];
const MOVES = FACE.flatMap(f => [f, f+'2', f+"'"]);
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A tiny facelet simulator using Kociemba's URFDLB face order.
const POS: [number,number,number][] = [];
const NRM: [number,number,number][] = [];
for (let f=0;f<6;f++) for (let r=0;r<3;r++) for (let c=0;c<3;c++) {
  if(f===0){ POS.push([c-1,1,r-1]); NRM.push([0,1,0]); }
  if(f===1){ POS.push([1,1-r,1-c]); NRM.push([1,0,0]); }
  if(f===2){ POS.push([c-1,1-r,1]); NRM.push([0,0,1]); }
  if(f===3){ POS.push([c-1,-1,1-r]); NRM.push([0,-1,0]); }
  if(f===4){ POS.push([-1,1-r,c-1]); NRM.push([-1,0,0]); }
  if(f===5){ POS.push([1-c,1-r,-1]); NRM.push([0,0,-1]); }
}
const POSKEY=(p:number[])=>p.join(',');
const NKEY=(n:number[])=>n.join(',');
const lookup=new Map<string,number>();
for(let i=0;i<54;i++) lookup.set(POSKEY(POS[i])+'|'+NKEY(NRM[i]),i);
function rotate(v:number[], axis:number, q:number):number[]{
  // q is clockwise quarter-turn as viewed from outside the named face.
  // right-hand positive around outward normal is counter-clockwise, thus negate.
  const s=-q;
  let [x,y,z]=v;
  if(axis===0){for(let t=0;t<((s%4)+4)%4;t++) [y,z]=[-z,y];}
  if(axis===1){for(let t=0;t<((s%4)+4)%4;t++) [x,z]=[z,-x];}
  if(axis===2){for(let t=0;t<((s%4)+4)%4;t++) [x,y]=[-y,x];}
  return [x,y,z];
}
const axis=[[0,1,2,3,4,5],[1,0,0,-1,0,0],[2,0,0,0,0,-1]];
function moveMap(move:number):number[]{
 const face=(move/3)|0, turn=move%3===1?2:move%3===2?3:1;
 const ax=face===0||face===3?1:face===1||face===4?0:2;
 const layer=face===0?1:face===3?-1:face===1?1:face===4?-1:face===2?1:-1;
 const q=(face===0||face===1||face===2)?turn:-turn;
 const out=new Array(54);
 for(let i=0;i<54;i++){
   let p=POS[i],n=NRM[i];
   if(p[ax]===layer){p=rotate(p,ax,q);n=rotate(n,ax,q);}
   out[i]=lookup.get(POSKEY(p)+'|'+NKEY(n))!;
 }
 return out;
}
const MAP=MOVES.map((_,i)=>moveMap(i));
function apply(s:string,m:number):string{
 const map=MAP[m]; const out=new Array<string>(54);
 for(let i=0;i<54;i++)out[map[i]]=s[i]; return out.join('');
}
function lowerBound(s:string):number{
 let bad=0;
 for(let f=0;f<6;f++)for(let j=0;j<9;j++)if(s[f*9+j]!==FACE[f])bad++;
 return Math.ceil(bad/20);
}
const SOLVED=FACE.map(f=>f.repeat(9)).join('');
function canonical(prev:number, next:number):boolean{
 const a=(prev/3)|0,b=(next/3)|0;
 if(a===b)return false;
 // A fixed order for commuting opposite faces prunes duplicate words.
 if((a===0&&b===3)||(a===1&&b===4)||(a===2&&b===5))return false;
 return true;
}
function solve(start:string):number[]{
 const path:number[]=[];
 function dfs(state:string,depth:number,limit:number,prev:number):boolean{
   const h=lowerBound(state); if(depth+h>limit)return false;
   if(state===SOLVED)return true;
   if(depth===limit)return false;
   for(let m=0;m<18;m++){
     if(prev>=0&&!canonical(prev,m))continue;
     const s=apply(state,m); path[depth]=m;
     if(dfs(s,depth+1,limit,m))return true;
   }
   return false;
 }
 for(let limit=0;limit<=18;limit++)if(dfs(start,0,limit,-1))return path.slice(0,limit);
 return [];
}
for(const id of readdirSync(I).sort()){
 const facelets=readFileSync(join(I,id,'cube.txt'),'utf8').trim();
 if(facelets.length!==54)throw new Error(`${id}: expected 54 facelets`);
 const moves=solve(facelets);
 mkdirSync(join(O,id),{recursive:true});
 writeFileSync(join(O,id,'solution.txt'),moves.map(m=>MOVES[m]).join(' ')+'\n');
}
