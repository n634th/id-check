// Prints the automatic spell drafts for a set, with the sentences a person still needs to handle.
//   node scripts/draft-report.mjs [data/set18.json]
import { readFileSync } from 'node:fs';
import { draftAll } from '../src/draft-abilities.js';
const set = JSON.parse(readFileSync(process.argv[2] || new URL('../data/set18.json', import.meta.url)));
const drafts = draftAll(set);
let clean = 0;
for (const u of Object.values(set.units).sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name))) {
  const d = drafts[u.id];
  if (!d.unread.length) clean++;
  console.log(`\n## ${u.name} (${u.cost}-cost ${u.role})`);
  console.log('   steps:', JSON.stringify(d.steps));
  if (d.onAttack) console.log('   on attack:', JSON.stringify(d.onAttack));
  if (d.perSecond) console.log('   every second:', JSON.stringify(d.perSecond));
  if (d.everyNthCast) console.log('   every', d.everyNthCast.n, 'casts:', JSON.stringify(d.everyNthCast.steps));
  for (const s of d.unread) console.log('   TO REVIEW:', s);
}
console.log(`\n${clean} of ${Object.keys(drafts).length} spells read completely; the rest have sentences marked TO REVIEW.`);
