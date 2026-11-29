import { readFileSync } from 'node:fs';
import { compBoard } from '../bench/compboard.mjs';
const raw = JSON.parse(readFileSync(new URL('../data/raw/advisor-meta_comps.metatft.json', import.meta.url)));
const pick = (n) => raw.comps.find((c) => c.name.includes(n));
const a = await compBoard(pick('DA_18_Vanguard, DA_18_Morgana'), 0);
const b = await compBoard(pick('DA_18_Invoker, DA_18_Ahri'), 1);
console.log(JSON.stringify({ a, b }));
