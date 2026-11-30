import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const FACES = 'URFDLB';
const CF = [[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]];
const EF = [[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]];
const CC = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EC = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];
const BASIC = [
{ cp:[3,0,1,2,4,5,6,7], co:[0,0,0,0,0,0,0,0], ep:[3,0,1,2,4,5,6,7,8,9,10,11], eo:[0,0,0,0,0,0,0,0,0,0,0,0] },
{ cp:[4,1,2,0,7,5,6,3], co:[2,0,0,1,1,0,0,2], ep:[8,1,2,3,11,5,6,7,4,9,10,0], eo:[0,0,0,0,0,0,0,0,0,0,0,0] },
{ cp:[1,5,2,3,0,4,6,7], co:[1,2,0,0,2,1,0,0], ep:[0,9,2,3,4,8,6,7,1,5,10,11], eo:[0,1,0,0,0,1,0,0,1,1,0,0] },
{ cp:[0,1,2,3,5,6,7,4], co:[0,0,0,0,0,0,0,0], ep:[0,1,2,3,5,6,7,4,8,9,10,11], eo:[0,0,0,0,0,0,0,0,0,0,0,0] },
{ cp:[0,2,6,3,4,1,5,7], co:[0,1,2,0,0,2,1,0], ep:[0,1,10,3,4,5,9,7,8,2,6,11], eo:[0,0,0,0,0,0,0,0,0,0,0,0] },
{ cp:[0,1,3,7,4,5,2,6], co:[0,0,1,2,0,0,2,1], ep:[0,1,2,11,4,5,6,10,8,9,3,7], eo:[0,0,0,1,0,0,0,1,0,0,1,1] }
];
function mul(a, b) {
const cp = new Uint8Array(8), co = new Uint8Array(8), ep = new Uint8Array(12), eo = new Uint8Array(12);
for (let i = 0; i < 8; i++) { const f = b.cp[i]; cp[i] = a.cp[f]; co[i] = (a.co[f] + b.co[i]) % 3; }
for (let i = 0; i < 12; i++) { const f = b.ep[i]; ep[i] = a.ep[f]; eo[i] = a.eo[f] ^ b.eo[i]; }
return { cp, co, ep, eo };
}
function inv(a) {
const cp = new Uint8Array(8), co = new Uint8Array(8), ep = new Uint8Array(12), eo = new Uint8Array(12);
for (let i = 0; i < 8; i++) { const p = a.cp[i]; cp[p] = i; co[p] = (3 - a.co[i]) % 3; }
for (let i = 0; i < 12; i++) { const p = a.ep[i]; ep[p] = i; eo[p] = a.eo[i]; }
return { cp, co, ep, eo };
}
function fromFacelets(s) {
const cp = new Uint8Array(8), co = new Uint8Array(8), ep = new Uint8Array(12), eo = new Uint8Array(12);
for (let i = 0; i < 8; i++) {
let o = 0; while (o < 3 && s[CF[i][o]] !== 'U' && s[CF[i][o]] !== 'D') o++;
cp[i] = CC.indexOf(s[CF[i][o]] + s[CF[i][(o+1)%3]] + s[CF[i][(o+2)%3]]); co[i] = o;
}
for (let i = 0; i < 12; i++) {
const a = s[EF[i][0]], b = s[EF[i][1]]; let j = EC.indexOf(a+b);
if (j >= 0) { ep[i] = j; eo[i] = 0; } else { ep[i] = EC.indexOf(b+a); eo[i] = 1; }
}
return { cp, co, ep, eo };
}
function toFacelets(c) {
const out = new Array(54);
for (let i = 0; i < 6; i++) out[9*i+4] = FACES[i];
for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CF[i][(n+c.co[i])%3]] = CC[c.cp[i]][n];
for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EF[i][(n+c.eo[i])%2]] = EC[c.ep[i]][n];
return out.join('');
}
const MOVES = [];
for (let f = 0; f < 6; f++) {
let c = { cp: Uint8Array.from(BASIC[f].cp), co: Uint8Array.from(BASIC[f].co), ep: Uint8Array.from(BASIC[f].ep), eo: Uint8Array.from(BASIC[f].eo) };
MOVES.push(c); c = mul(c, BASIC[f]); MOVES.push(c); c = mul(c, BASIC[f]); MOVES.push(c);
}
const BASIS = [
[[0,1,0],[1,0,0],[0,0,1]], [[1,0,0],[0,0,-1],[0,-1,0]], [[0,0,1],[1,0,0],[0,-1,0]],
[[0,-1,0],[1,0,0],[0,0,-1]], [[-1,0,0],[0,0,1],[0,-1,0]], [[0,0,-1],[-1,0,0],[0,-1,0]]
];
const posToIdx = new Map(), idxToPos = [];
for (let f = 0; f < 6; f++) {
const [n, r, d] = BASIS[f];
for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
const p = [n[0]*2+r[0]*(col-1)+d[0]*(row-1), n[1]*2+r[1]*(col-1)+d[1]*(row-1), n[2]*2+r[2]*(col-1)+d[2]*(row-1)];
posToIdx.set(p.join(','), f*9+row*3+col); idxToPos.push(p);
}
}
function makeTransform(fn, cmap) {
const perm = new Int32Array(54);
for (let i = 0; i < 54; i++) { const [x,y,z] = idxToPos[i]; const [nx,ny,nz] = fn(x,y,z); perm[i] = posToIdx.get(`${nx},${ny},${nz}`); }
return { perm, cmap };
}
const T_URF3 = makeTransform((x,y,z)=>[y,z,x], {U:'R',R:'F',F:'U',D:'L',L:'B',B:'D'});
const T_U4   = makeTransform((x,y,z)=>[-z,y,x], {U:'U',D:'D',R:'F',F:'L',L:'B',B:'R'});
const T_F2   = makeTransform((x,y,z)=>[-x,-y,z], {U:'D',D:'U',R:'L',L:'R',F:'F',B:'B'});
const T_LR2  = makeTransform((x,y,z)=>[-x,y,z], {U:'U',D:'D',R:'L',L:'R',F:'F',B:'B'});
function applyT(s, T) { const o = new Array(54); for (let i = 0; i < 54; i++) o[T.perm[i]] = T.cmap[s[i]]; return o.join(''); }
const UNMAP_FACE = [[0,1,2,3,4,5],[2,0,1,5,3,4],[1,2,0,4,5,3]];
function deriveCubieSym(T, isMirror, swapsFR) {
const cpMap = new Uint8Array(8), epMap = new Uint8Array(12);
const f2c = new Int8Array(54).fill(-1), f2e = new Int8Array(54).fill(-1);
for (let i = 0; i < 8; i++) for (let o = 0; o < 3; o++) f2c[CF[i][o]] = i;
for (let i = 0; i < 12; i++) for (let o = 0; o < 2; o++) f2e[EF[i][o]] = i;
for (let i = 0; i < 8; i++) cpMap[f2c[T.perm[CF[i][0]]]] = i;
for (let i = 0; i < 12; i++) epMap[f2e[T.perm[EF[i][0]]]] = i;
return { cpMap, epMap, isMirror, swapsFR };
}
const G_U4 = deriveCubieSym(T_U4, false, true);
const G_F2 = deriveCubieSym(T_F2, false, false);
const G_LR = deriveCubieSym(T_LR2, true, false);
function compSym(A, B) {
const cpMap = new Uint8Array(8), epMap = new Uint8Array(12);
for (let i = 0; i < 8; i++) cpMap[i] = A.cpMap[B.cpMap[i]];
for (let i = 0; i < 12; i++) epMap[i] = A.epMap[B.epMap[i]];
return { cpMap, epMap, isMirror: A.isMirror !== B.isMirror, swapsFR: A.swapsFR !== B.swapsFR };
}
const ID_SYM = { cpMap: Uint8Array.from([0,1,2,3,4,5,6,7]), epMap: Uint8Array.from([0,1,2,3,4,5,6,7,8,9,10,11]), isMirror: false, swapsFR: false };
const SYM16 = [];
for (let f2 = 0; f2 < 2; f2++)
for (let u4 = 0; u4 < 4; u4++)
for (let lr = 0; lr < 2; lr++) {
let g = ID_SYM;
if (f2) g = compSym(g, G_F2);
for (let k = 0; k < u4; k++) g = compSym(g, G_U4);
if (lr) g = compSym(g, G_LR);
SYM16.push(g);
}
const C = Array.from({ length: 13 }, () => new Int32Array(13));
for (let n = 0; n <= 12; n++) { C[n][0] = 1; for (let k = 1; k <= n; k++) C[n][k] = C[n-1][k-1] + C[n-1][k]; }
const getTwist = (co) => { let r = 0; for (let i = 0; i < 7; i++) r = r * 3 + co[i]; return r; };
const setTwist = (t) => { const co = new Uint8Array(8); let s = 0; for (let i = 6; i >= 0; i--) { const v = t % 3; co[i] = v; s += v; t = (t / 3) | 0; } co[7] = (3 - (s % 3)) % 3; return co; };
const getFlip = (eo) => { let r = 0; for (let i = 0; i < 11; i++) r = (r << 1) | eo[i]; return r; };
const setFlip = (fl) => { const eo = new Uint8Array(12); let p = 0; for (let i = 10; i >= 0; i--) { const v = fl & 1; eo[i] = v; p ^= v; fl >>= 1; } eo[11] = p; return eo; };
const getSlice = (ep) => { let r = 0, k = 3; for (let i = 11; i >= 0 && k >= 0; i--) if (ep[i] >= 8) { r += C[i][k + 1]; k--; } return 494 - r; };
const setSlice = (sl) => { let r = 494 - sl, k = 3, e = 8, o = 0; const ep = new Uint8Array(12); for (let i = 11; i >= 0; i--) { if (k >= 0 && r >= C[i][k + 1]) { r -= C[i][k + 1]; ep[i] = e++; k--; } else ep[i] = o++; } return ep; };
function permToIdx(arr, len, offset = 0) {
let idx = 0;
for (let i = len - 1; i > 0; i--) {
let s = 0; const v = arr[offset + i];
for (let j = i - 1; j >= 0; j--) if (arr[offset + j] > v) s++;
idx = (idx + s) * i;
}
return idx;
}
function idxToPerm(idx, len, offset = 0) {
const arr = new Uint8Array(len), avail = [], digits = new Uint8Array(len);
for (let i = 0; i < len; i++) avail.push(i + offset);
for (let i = 1; i < len; i++) { digits[i] = idx % (i + 1); idx = (idx / (i + 1)) | 0; }
for (let i = len - 1; i >= 0; i--) arr[i] = avail.splice(i - digits[i], 1)[0];
return arr;
}
const P2_MOVES = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const P2_FACE = P2_MOVES.map(m => (m / 3) | 0);
const IS_P2 = new Uint8Array(18);
for (const m of P2_MOVES) IS_P2[m] = 1;
const N_TWIST = 2187;
const N_CLASS = 64430;
const twistMove = new Uint16Array(N_TWIST * 18);
const flipMove = new Uint16Array(2048 * 18);
const sliceMove = new Uint16Array(495 * 18);
const twistConj = new Uint16Array(N_TWIST * 16);
const sliceConj = new Uint16Array(495 * 16);
const sliceFlipMask = new Uint16Array(495 * 16);
const flipPermConj = new Uint16Array(2048 * 16);
const symInv = new Uint8Array(16);
const rawToSymFS = new Int32Array(495 * 2048).fill(-1);
const classRepFS = new Int32Array(N_CLASS);
const classSelfSym = new Uint16Array(N_CLASS);
const classMove = new Int32Array(N_CLASS * 18);
const pruneP1 = new Uint8Array(N_CLASS * N_TWIST);
const cpMove = new Uint16Array(40320 * 10);
const epMove = new Uint16Array(40320 * 10);
const spMove = new Uint8Array(24 * 10);
const pruneSliceCP = new Uint8Array(24 * 40320);
const pruneSliceEP = new Uint8Array(24 * 40320);
function buildTables() {
for (let t = 0; t < N_TWIST; t++) { const co = setTwist(t); for (let m = 0; m < 18; m++) { const mv = MOVES[m]; let nt = 0; for (let i = 0; i < 7; i++) nt = nt * 3 + ((co[mv.cp[i]] + mv.co[i]) % 3); twistMove[t*18+m] = nt; } }
for (let fl = 0; fl < 2048; fl++) { const eo = setFlip(fl); for (let m = 0; m < 18; m++) { const mv = MOVES[m]; let nf = 0; for (let i = 0; i < 11; i++) nf = (nf << 1) | (eo[mv.ep[i]] ^ mv.eo[i]); flipMove[fl*18+m] = nf; } }
for (let sl = 0; sl < 495; sl++) { const ep = setSlice(sl), tmp = new Uint8Array(12); for (let m = 0; m < 18; m++) { const mv = MOVES[m]; for (let i = 0; i < 12; i++) tmp[i] = ep[mv.ep[i]]; sliceMove[sl*18+m] = getSlice(tmp); } }
for (let t = 0; t < N_TWIST; t++) {
const co = setTwist(t);
for (let s = 0; s < 16; s++) {
const g = SYM16[s]; let nt = 0;
for (let i = 0; i < 7; i++) { let v = co[g.cpMap[i]]; if (g.isMirror) v = (3 - v) % 3; nt = nt * 3 + v; }
twistConj[t*16+s] = nt;
}
}
for (let fl = 0; fl < 2048; fl++) {
const eo = setFlip(fl);
for (let s = 0; s < 16; s++) {
const g = SYM16[s]; let nf = 0;
for (let i = 0; i < 11; i++) nf = (nf << 1) | eo[g.epMap[i]];
flipPermConj[fl*16+s] = nf;
}
}
for (let sl = 0; sl < 495; sl++) {
const ep = setSlice(sl), tmp = new Uint8Array(12);
for (let s = 0; s < 16; s++) {
const g = SYM16[s]; let mask = 0;
for (let i = 0; i < 12; i++) {
const piece = ep[g.epMap[i]]; tmp[i] = piece;
if (i < 11 && g.swapsFR && ((i >= 8) !== (piece >= 8))) mask |= (1 << (10 - i));
}
sliceConj[sl*16+s] = getSlice(tmp);
sliceFlipMask[sl*16+s] = mask;
}
}
for (let s = 0; s < 16; s++) {
for (let s2 = 0; s2 < 16; s2++) {
const c = compSym(SYM16[s], SYM16[s2]);
let ok = !c.isMirror && !c.swapsFR;
for (let i = 0; i < 8 && ok; i++) if (c.cpMap[i] !== i) ok = false;
for (let i = 0; i < 12 && ok; i++) if (c.epMap[i] !== i) ok = false;
if (ok) { symInv[s] = s2; break; }
}
}
let nClass = 0;
for (let sl = 0; sl < 495; sl++) {
for (let fl = 0; fl < 2048; fl++) {
const raw = (sl << 11) | fl;
if (rawToSymFS[raw] !== -1) continue;
const cid = nClass++;
classRepFS[cid] = raw;
let mask = 0;
for (let s = 0; s < 16; s++) {
const r2 = (sliceConj[sl*16+s] << 11) | (flipPermConj[fl*16+s] ^ sliceFlipMask[sl*16+s]);
if (r2 === raw) mask |= (1 << s);
if (rawToSymFS[r2] === -1) rawToSymFS[r2] = (cid << 4) | symInv[s];
}
classSelfSym[cid] = mask;
}
}
for (let cid = 0; cid < N_CLASS; cid++) {
const raw = classRepFS[cid], sl = raw >> 11, fl = raw & 2047;
const sOff = sl * 18, fOff = fl * 18;
for (let m = 0; m < 18; m++) classMove[cid*18+m] = rawToSymFS[(sliceMove[sOff+m] << 11) | flipMove[fOff+m]];
}
pruneP1.fill(255); pruneP1[0] = 0;
let q = [0];
const MAX_D = 9;
for (let d = 0; d < MAX_D; d++) {
const nd = d + 1;
if (d <= 6) {
const nq = [];
for (let qi = 0; qi < q.length; qi++) {
const idx = q[qi], cid = (idx / N_TWIST) | 0, t = idx - cid * N_TWIST;
const cmOff = cid * 18, tOff = t * 18;
for (let m = 0; m < 18; m++) {
const cm = classMove[cmOff + m], nCid = cm >> 4, s = cm & 15;
const nt = twistConj[twistMove[tOff + m] * 16 + s], nIdx = nCid * N_TWIST + nt;
if (pruneP1[nIdx] === 255) {
pruneP1[nIdx] = nd; nq.push(nIdx);
const selfMask = classSelfSym[nCid];
if (selfMask !== 1) for (let ss = 1; ss < 16; ss++) if ((selfMask >> ss) & 1) {
const idx2 = nCid * N_TWIST + twistConj[nt * 16 + ss];
if (pruneP1[idx2] === 255) { pruneP1[idx2] = nd; nq.push(idx2); }
}
}
}
}
q = nq;
} else {
q = null;
for (let cid = 0; cid < N_CLASS; cid++) {
const base = cid * N_TWIST, cmOff = cid * 18;
for (let t = 0; t < N_TWIST; t++) {
if (pruneP1[base + t] !== d) continue;
const tOff = t * 18;
for (let m = 0; m < 18; m++) {
const cm = classMove[cmOff + m], nCid = cm >> 4, s = cm & 15;
const nt = twistConj[twistMove[tOff + m] * 16 + s], nIdx = nCid * N_TWIST + nt;
if (pruneP1[nIdx] === 255) {
pruneP1[nIdx] = nd;
const selfMask = classSelfSym[nCid];
if (selfMask !== 1) for (let ss = 1; ss < 16; ss++) if ((selfMask >> ss) & 1) {
const idx2 = nCid * N_TWIST + twistConj[nt * 16 + ss];
if (pruneP1[idx2] === 255) pruneP1[idx2] = nd;
}
}
}
}
}
}
}
for (let i = 0; i < pruneP1.length; i++) if (pruneP1[i] === 255) pruneP1[i] = MAX_D + 1;
for (let cp = 0; cp < 40320; cp++) {
const p = idxToPerm(cp, 8, 0), tmp = new Uint8Array(8);
for (let mi = 0; mi < 10; mi++) { const mv = MOVES[P2_MOVES[mi]]; for (let i = 0; i < 8; i++) tmp[i] = p[mv.cp[i]]; cpMove[cp*10+mi] = permToIdx(tmp, 8, 0); }
}
for (let ep = 0; ep < 40320; ep++) {
const p = idxToPerm(ep, 8, 0), tmp = new Uint8Array(8);
for (let mi = 0; mi < 10; mi++) { const mv = MOVES[P2_MOVES[mi]]; for (let i = 0; i < 8; i++) tmp[i] = p[mv.ep[i]]; epMove[ep*10+mi] = permToIdx(tmp, 8, 0); }
}
for (let sp = 0; sp < 24; sp++) {
const p = idxToPerm(sp, 4, 8), tmp = new Uint8Array(4);
for (let mi = 0; mi < 10; mi++) { const mv = MOVES[P2_MOVES[mi]]; for (let i = 0; i < 4; i++) tmp[i] = p[mv.ep[8+i] - 8]; spMove[sp*10+mi] = permToIdx(tmp, 4, 0); }
}
function bfsP2(table, mA, mB) {
table.fill(255); table[0] = 0; let done = 1, depth = 0, total = 24 * 40320;
while (done < total) {
const nd = depth + 1;
for (let idx = 0; idx < total; idx++) {
if (table[idx] !== depth) continue;
const a = (idx / 40320) | 0, b = idx - a * 40320, aO = a * 10, bO = b * 10;
for (let m = 0; m < 10; m++) { const ni = mA[aO+m]*40320 + mB[bO+m]; if (table[ni] === 255) { table[ni] = nd; done++; } }
}
depth = nd;
}
}
bfsP2(pruneSliceCP, spMove, cpMove);
bfsP2(pruneSliceEP, spMove, epMove);
}
const cpA = new Uint8Array(8), cpB = new Uint8Array(8);
const epA = new Uint8Array(12), epB = new Uint8Array(12);
function solveCube(facelets, perViewBudget) {
const c0 = fromFacelets(facelets);
const invStr = toFacelets(inv(c0));
const views = [];
for (let invFlag = 0; invFlag < 2; invFlag++) {
let str = invFlag ? invStr : facelets;
for (let s = 0; s < 3; s++) {
const vc = fromFacelets(str);
views.push({
cube: vc, sym: s, inv: invFlag,
twist: getTwist(vc.co), flip: getFlip(vc.eo), slice: getSlice(vc.ep),
nodes: 0
});
if (s < 2) str = applyT(str, T_URF3);
}
}
let bestMoves = null, bestLen = 23;
const p1Path = new Int32Array(24), p2Path = new Int32Array(24);
let p2Depth = 0, curView = null, curD1 = 0, viewLimit = 0;
function recordSolution(view, d1, d2) {
const total = d1 + d2;
if (total >= bestLen) return;
const umap = UNMAP_FACE[view.sym];
const mapped = new Array(total);
for (let i = 0; i < d1; i++) { const m = p1Path[i]; mapped[i] = umap[(m/3)|0]*3 + (m%3); }
for (let i = 0; i < d2; i++) { const m = P2_MOVES[p2Path[i]]; mapped[d1+i] = umap[(m/3)|0]*3 + (m%3); }
if (view.inv) {
mapped.reverse();
for (let i = 0; i < mapped.length; i++) { const f = (mapped[i]/3)|0; mapped[i] = f*3 + (2 - (mapped[i]%3)); }
}
bestLen = total;
bestMoves = mapped;
}
function searchP2(cp, ep, sp, depth, lastFace) {
curView.nodes++;
if (curView.nodes > viewLimit) return false;
if (depth === 0) return (cp | ep | sp) === 0;
const cpOff = cp * 10, epOff = ep * 10, spOff = sp * 10;
if (depth === 1) {
for (let mi = 0; mi < 10; mi++) {
const f = P2_FACE[mi];
if (lastFace >= 10 ? f === lastFace - 10 : (f === lastFace || (lastFace >= 0 && f + 3 === lastFace))) continue;
if (spMove[spOff + mi] === 0 && cpMove[cpOff + mi] === 0 && epMove[epOff + mi] === 0) {
p2Path[p2Depth - 1] = mi;
return true;
}
}
return false;
}
const nextD = depth - 1;
for (let mi = 0; mi < 10; mi++) {
const f = P2_FACE[mi];
if (lastFace >= 10 ? f === lastFace - 10 : (f === lastFace || (lastFace >= 0 && f + 3 === lastFace))) continue;
const nsp = spMove[spOff + mi], ncp = cpMove[cpOff + mi];
if (pruneSliceCP[nsp * 40320 + ncp] > nextD) continue;
const nep = epMove[epOff + mi];
if (pruneSliceEP[nsp * 40320 + nep] > nextD) continue;
p2Path[p2Depth - depth] = mi;
if (searchP2(ncp, nep, nsp, nextD, f)) return true;
if (curView.nodes > viewLimit) return false;
}
return false;
}
function enterP2(lastFace) {
let cSrc = curView.cube.cp, cDst = cpA, cTmp = cpB;
let eSrc = curView.cube.ep, eDst = epA, eTmp = epB;
if (curD1 === 0) { cDst = cSrc; eDst = eSrc; }
else {
for (let i = 0; i < curD1; i++) {
const mv = MOVES[p1Path[i]], mCp = mv.cp, mEp = mv.ep;
for (let j = 0; j < 8; j++) cDst[j] = cSrc[mCp[j]];
for (let j = 0; j < 12; j++) eDst[j] = eSrc[mEp[j]];
cSrc = cDst; cDst = cTmp; cTmp = cSrc;
eSrc = eDst; eDst = eTmp; eTmp = eSrc;
}
cDst = cSrc; eDst = eSrc;
}
const cp = permToIdx(cDst, 8, 0), ep = permToIdx(eDst, 8, 0), sp = permToIdx(eDst, 4, 8);
let h2 = pruneSliceCP[sp * 40320 + cp];
const h2b = pruneSliceEP[sp * 40320 + ep];
if (h2b > h2) h2 = h2b;
const maxD2 = Math.min(bestMoves ? 11 : 14, bestLen - 1 - curD1);
if (h2 > maxD2) return;
const saved = viewLimit;
const cap = curView.nodes + (bestMoves ? 25000 : 80000);
if (cap < viewLimit) viewLimit = cap;
for (let d2 = h2; d2 <= maxD2; d2++) {
p2Depth = d2;
if (searchP2(cp, ep, sp, d2, lastFace >= 0 ? 10 + lastFace : -1)) {
recordSolution(curView, curD1, d2);
viewLimit = saved;
return;
}
if (curView.nodes > viewLimit) break;
}
viewLimit = saved;
}
function searchP1(twist, flip, slice, depth, lastFace) {
curView.nodes++;
if (curView.nodes > viewLimit) return;
if (depth === 0) {
if ((slice | flip | twist) === 0) enterP2(lastFace);
return;
}
const tOff = twist * 18, fOff = flip * 18, sOff = slice * 18;
if (depth === 1) {
for (let m = 0; m < 18; m++) {
if (IS_P2[m]) continue;
const f = (m / 3) | 0;
if (lastFace >= 10 ? f === lastFace - 10 : (f === lastFace || (lastFace >= 0 && f + 3 === lastFace))) continue;
if (sliceMove[sOff + m] === 0 && flipMove[fOff + m] === 0 && twistMove[tOff + m] === 0) {
p1Path[curD1 - 1] = m;
enterP2(f);
if (curView.nodes > viewLimit || curD1 >= bestLen) return;
}
}
return;
}
const nextD = depth - 1;
for (let m = 0; m < 18; m++) {
const f = (m / 3) | 0;
if (lastFace >= 10 ? f === lastFace - 10 : (f === lastFace || (lastFace >= 0 && f + 3 === lastFace))) continue;
const nt = twistMove[tOff + m], nf = flipMove[fOff + m], ns = sliceMove[sOff + m];
const sym = rawToSymFS[(ns << 11) | nf];
if (pruneP1[(sym >> 4) * N_TWIST + twistConj[(nt << 4) | (sym & 15)]] > nextD) continue;
p1Path[curD1 - depth] = m;
searchP1(nt, nf, ns, nextD, f);
if (curView.nodes > viewLimit || curD1 >= bestLen) return;
}
}
function curBudget() {
if (bestLen <= 15) return 20000;
if (bestLen === 16) return 120000;
if (bestLen === 17) return 320000;
return perViewBudget;
}
for (let d1 = 0; d1 < bestLen; d1++) {
curD1 = d1;
let anyActive = false;
for (let vi = 0; vi < 6; vi++) {
if (d1 >= bestLen) break;
const lim = curBudget();
curView = views[vi];
if (curView.nodes >= lim) continue;
anyActive = true;
const sym0 = rawToSymFS[(curView.slice << 11) | curView.flip];
if (pruneP1[(sym0 >> 4) * N_TWIST + twistConj[(curView.twist << 4) | (sym0 & 15)]] > d1) continue;
viewLimit = lim;
searchP1(curView.twist, curView.flip, curView.slice, d1, -1);
}
if (!anyActive) break;
}
return bestMoves ?? [];
}
const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
buildTables();
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const PER_VIEW_BUDGET = 3000000;
for (const id of readdirSync(I).sort()) {
const s = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
const moves = solveCube(s, PER_VIEW_BUDGET);
mkdirSync(join(O, id), { recursive: true });
writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
