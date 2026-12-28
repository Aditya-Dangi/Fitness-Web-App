/**
 * Builds src/assets/data/exercises.json from tools/catalogue.txt, then
 * tools/catalogue-more.txt, which lists the rest of Free Exercise DB.
 *
 *   node tools/catalogue.mjs [free-exercise-db.json]
 *
 * Steps come from Free Exercise DB (public domain) or from catalogue.txt. Its
 * photos are not used. Videos already in the output are kept; tools/videos.mjs
 * finds the missing ones.
 */
import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const OUTPUT = new URL('../src/assets/data/exercises.json', import.meta.url);

/** Free Exercise DB muscles as the regions of the figure. */
const REGION = {
  abdominals: 'abs',
  chest: 'pectorals',
  'lower back': 'spine',
  'middle back': 'upper back',
  neck: 'levator scapulae',
  quadriceps: 'quads',
  shoulders: 'delts',
};
const region = name => REGION[name] ?? name;

const file = process.argv[2];
const source = file ? JSON.parse(await readFile(file, 'utf8')) : await (await fetch(SOURCE)).json();
const known = new Map(source.map(exercise => [exercise.id, exercise]));
const previous = new Map(
  JSON.parse(await readFile(OUTPUT, 'utf8').catch(() => '[]')).map(exercise => [exercise.id, exercise])
);

const read = async name => (await readFile(new URL(name, import.meta.url), 'utf8')).split(/\r?\n/);
const steps = entry => (entry?.instructions ?? []).map(step => step.replace(/\s+/g, ' ').trim()).filter(Boolean);
const GRIPPED = new Set(['barbell', 'dumbbell', 'kettlebell', 'cable', 'band']);
const heldWith = equipment => (GRIPPED.has(equipment) ? equipment : 'none');

const exercises = [];
function add({ id, name, move, equipment, load, target, entry }) {
  const primary =
    target || (entry.category === 'cardio' ? 'cardiovascular system' : region(entry.primaryMuscles[0]));
  const others = entry ? [...entry.primaryMuscles, ...entry.secondaryMuscles].map(region) : [];
  // The figure stands still, with the muscles lit, when it has no such movement.
  const still = move === '-';
  exercises.push({
    id,
    name,
    move: still ? 'idle' : move,
    load: still ? 'none' : load ?? heldWith(equipment),
    target: primary,
    secondary: [...new Set(others)].filter(item => item !== primary),
    equipment,
    level: entry?.level ?? 'beginner',
    steps: steps(entry),
    videos: previous.get(id)?.videos ?? [],
  });
}

/** Indented lines add to the exercise above them; true when the line was one. */
function detail(line) {
  if (!line.startsWith('  ')) return false;
  const current = exercises[exercises.length - 1];
  if (line.startsWith('  + ')) current.secondary = line.slice(4).split(',').map(item => item.trim());
  else if (line.startsWith('  @ ')) current.level = line.slice(4).trim();
  else current.steps.push(line.trim());
  return true;
}

for (const line of await read('./catalogue.txt')) {
  if (!line.trim() || line.startsWith('#') || detail(line)) continue;
  const [id, name, from, move, gear, target] = line.split('|').map(part => part.trim());
  const [equipment, load] = gear.split(':');
  const entry = from === '-' ? null : known.get(from);
  if (from !== '-' && !entry) throw new Error(`${id}: ${from} is not in Free Exercise DB`);
  add({ id, name, move, equipment, load, target, entry });
}

// Names from the database are in title case; ours are in sentence case.
const PROPER =
  /^(EZ|JM|IT|T-bar|V-bar|Arnold|Bulgarian|Romanian|Turkish|Zottman|Cuban|Janda|Pallof|Frankenstein|Jefferson|Zercher|Bosu|Tate|Svend|Bradford|Russian|Nordic|Otis|Conan's|Achilles|Rocky)/i;
const sentence = name =>
  name
    .replace(/\S+/g, (word, at) => (at === 0 || PROPER.test(word) ? word : word.toLowerCase()))
    .replace(/-[A-Z]/g, letter => letter.toLowerCase());
const slug = name => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const named = new Map(source.map(exercise => [exercise.name, exercise]));
let group = [];
for (const line of await read('./catalogue-more.txt')) {
  if (line.startsWith('## ')) group = line.slice(3).split(':').map(part => part.trim());
  if (!line.trim() || line.startsWith('#') || line.startsWith('x ') || detail(line)) continue;
  const [from, ours, movement] = line.split('|').map(part => part.trim());
  const [move, load] = movement.split(':');
  const entry = named.get(from);
  if (!entry) throw new Error(`${from} is not in Free Exercise DB`);
  const name = sentence(ours || from);
  add({ id: slug(name), name, move, equipment: group[0], load: load ?? group[1], entry });
}

const ids = new Set(exercises.map(exercise => exercise.id));
if (ids.size !== exercises.length) {
  const all = exercises.map(exercise => exercise.id);
  throw new Error(`Two exercises share an id: ${all.filter((id, i) => all.indexOf(id) !== i).join(', ')}`);
}
const unclear = exercises.filter(exercise => !exercise.steps.length);
if (unclear.length) throw new Error(`No steps for ${unclear.map(exercise => exercise.id).join(', ')}`);
await writeFile(OUTPUT, `[\n${exercises.map(exercise => JSON.stringify(exercise)).join(',\n')}\n]\n`);
console.log(`${exercises.length} exercises, ${exercises.filter(e => !e.videos.length).length} without a video`);
