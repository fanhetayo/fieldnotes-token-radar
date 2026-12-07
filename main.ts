import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';
const here = fileURLToPath(new URL('.', import.meta.url));
function arg(name: string, fallback: string) { const i = process.argv.indexOf('--'+name); return i >= 0 ? process.argv[i+1] ?? fallback : process.argv.find(x=>x.startsWith('--'+name+'='))?.split('=').slice(1).join('=') ?? fallback; }
const input = arg('input','/input/snapshot.json');
const out = arg('output',process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = parseSnapshot(readFileSync(input.endsWith('.json') ? input : join(input,'snapshot.json'),'utf8'));
const radar = buildRadar(snapshot);
if (radar.rows.length < 100 || radar.rows.length > 4000) throw new Error('Board must contain 100 to 4000 rows');
mkdirSync(join(out,'dashboard'),{recursive:true});
mkdirSync(join(out,'screenshots'),{recursive:true});
writeFileSync(join(out,'board.json'),JSON.stringify({rows:radar.rows})+'\n');
writeFileSync(join(out,'data.js'),dataScript(radar));
for (const name of ['index.html','app.css','app.js']) copyFileSync(join(here,'dashboard',name),join(out,'dashboard',name));
const shots = readdirSync(join(here,'screenshots')).filter(n=>/\.(png|jpe?g)$/i.test(n)).sort();
for (const n of shots) copyFileSync(join(here,'screenshots',n),join(out,'screenshots',n));
const status = {prototype:true,submission_ready:false,screenshots:shots.length,screenshot_requirement:shots.length >= 3 && shots.length <= 4 ? 'Pending visual and dimension verification' : 'INCOMPLETE: three original browser captures required',dossier:'incomplete',rows:radar.board_size,watchlist:radar.watchlist_size,early:radar.early_size,excluded:radar.excluded_size};
if (shots.length >= 3 && shots.length <= 4) {
  const dossier = buildDossier(out,{text_max_bytes:65536,screenshots:{max:4,max_bytes:524288},dashboard:{max_files:400,max_bytes:4194304}});
  if (Buffer.byteLength(dossier)>1572864) throw new Error('Dossier exceeds gate limit');
  writeFileSync(join(out,'dossier.json'),dossier); status.dossier='generated; screenshot dimensions and visual state require verification';
} else if (existsSync(join(out,'dossier.json'))) rmSync(join(out,'dossier.json'));
writeFileSync(join(out,'prototype-status.json'),JSON.stringify(status,null,2)+'\n');
console.log(JSON.stringify(status,null,2));
