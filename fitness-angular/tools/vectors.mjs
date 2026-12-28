/**
 * Builds src/assets/data/exercises.vec, which lets the app search by meaning.
 * Run it again whenever exercises are added, removed or reordered:
 *
 *   npm install --no-save @huggingface/transformers@3.8.1
 *   node tools/vectors.mjs
 *
 * Each exercise gets three vectors of 384 signed bytes, in catalogue order: what
 * it is, what it helps with, and which result it leads to. core/ai/meaning-search.ts reads them, and has
 * to use the same model.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const MODEL = 'Xenova/all-MiniLM-L6-v2';
const DATA = new URL('../src/assets/data/', import.meta.url);

const MUSCLE = {
  pectorals: 'a bigger, stronger chest',
  'serratus anterior': 'healthy shoulder blades and serratus',
  lats: 'a wider back',
  traps: 'bigger traps and a strong neck and upper back',
  'upper back': 'a thicker, stronger upper back',
  delts: 'broad, strong shoulders',
  spine: 'a stronger lower back',
  biceps: 'bigger arms and biceps',
  forearms: 'stronger grip and forearms',
  triceps: 'toned, bigger triceps and arms',
  quads: 'stronger legs and thighs',
  adductors: 'inner thighs and groin strength',
  glutes: 'a rounder, stronger butt',
  hamstrings: 'strong hamstrings at the back of the legs',
  abductors: 'outer hips and knee stability',
  calves: 'bigger calves and stronger ankles',
  abs: 'a flat stomach, six pack, strong core and losing belly fat',
  'cardiovascular system': 'losing weight, burning fat and calories, stamina and a healthy heart',
  'levator scapulae': 'relieving a stiff, tight neck',
};

/** What a movement helps with in everyday words. The first match is used. */
const PURPOSE = [
  [/^(face-pull|band-face-pull|band-pull-apart|reverse-fly|cable-external|band-external)/, 'fixing bad posture and rounded shoulders from sitting at a desk'],
  [/^(band-internal|scapular|arm-circles|kettlebell-halo)/, 'warming up the shoulders, shoulder health and injury prevention'],
  [/(^|-)rows?(-|$)/, 'better posture and a stronger back for people who sit all day'],
  [/^(chest-stretch|shoulder-stretch|triceps-stretch)/, 'loosening tight shoulders and chest after typing or sitting at a desk all day'],
  [/^(neck-tilt|chin-to-chest)/, 'relieving neck pain and tension from looking at a phone or computer'],
  [/^(hip-flexor|butterfly|quad-stretch|seated-forward|toe-touch|calf-stretch|side-stretch|torso-twist)/, 'flexibility, loosening tight hips and legs, cooling down after running or sitting all day'],
  [/^(cat-cow|childs-pose|cobra)/, 'relieving a stiff, sore lower back; relaxing, gentle mobility before bed or in the morning'],
  [/^(dead-bug|bird-dog|pallof|band-pallof|plank)/, 'gentle core stability that protects a weak or painful lower back'],
  [/^(glute-bridge|single-leg-glute)/, 'waking up glutes after sitting, easy on the knees and lower back'],
  [/^(farmers|suitcase)/, 'carrying heavy shopping bags and groceries, everyday strength'],
  [/^(box-jump|jump-squat|power-|kettlebell-snatch|dumbbell-snatch|skater)/, 'explosive power, jumping higher and running faster for sport and basketball'],
  [/^(stationary-bike|rowing-machine|march|elliptical|recumbent|treadmill-walk|walking|aqua)|swimming/, 'low impact cardio that is easy on bad knees and joints, for beginners and older adults'],
  [/^(running|sprint|jump-rope|high-knees|burpee|jumping-jack|mountain-climber|battle)/, 'getting out of breath, burning calories fast, warming up, conditioning'],
  [/(side-bend|russian-twist|woodchop|side-plank|heel-touch|bicycle)/, 'love handles, obliques and a slimmer waist'],
  [/^(pistol|single-leg|dumbbell-single|step-up|dumbbell-step|bulgarian|standing-leg)/, 'better balance, not falling over when older, climbing stairs'],
  [/^(machine|leg-press|leg-extension|leg-curl)/, 'beginners in the gym who want a safe, guided machine'],
  [/^(knee-push-up|incline-push-up)/, 'beginners who cannot do a full push-up yet'],
  [/^(inverted-row|scapular-pull)/, 'working towards a first pull-up'],
  [/deadlift|hinge|swing|good-morning/, 'lifting things off the floor safely with the hips, strong posterior chain'],
  [/^(wall-sit|bw-squat|reverse-lunge)/, 'training legs at home, getting out of a chair easily'],
  [/^foam-roll/, 'easing sore, tight {muscle} and recovering after running or training'],
  [/stretch|circle/, 'flexibility, loosening tight, sore {muscle}, warming up or cooling down'],
  [/jump|hop|bound|throw|slam/, 'explosive power for sport, jumping higher and moving faster'],
];

const file = await readFile(new URL('exercises.json', DATA), 'utf8');
const exercises = JSON.parse(file);
const kit = e => (e.equipment === 'body weight' ? 'at home without equipment' : `with a ${e.equipment}`);
const texts = exercises.flatMap(e => {
  const purpose = PURPOSE.find(([pattern]) => pattern.test(e.id))?.[1].replace('{muscle}', e.target);
  return [
    `${e.name}, ${kit(e)}. ${e.steps[0]}`,
    purpose ?? `${e.name} for ${MUSCLE[e.target]}`,
    MUSCLE[e.target],
  ];
});

const require = createRequire(join(process.cwd(), 'package.json'));
const { pipeline } = await import(
  pathToFileURL(join(require.resolve('@huggingface/transformers'), '..', 'transformers.node.mjs')).href
);
const embed = await pipeline('feature-extraction', MODEL, { dtype: 'q8' });
const bytes = new Int8Array(texts.length * 384);
for (let i = 0; i < texts.length; i++) {
  // One at a time: padding a batch shifts the results of a quantised model.
  const { data } = await embed(texts[i], { pooling: 'mean', normalize: true });
  // Components of these vectors stay well below 0.4; clamp the rare outlier.
  data.forEach((value, j) => (bytes[i * 384 + j] = Math.max(-127, Math.min(127, Math.round(value * 320)))));
}
await writeFile(new URL('exercises.vec', DATA), bytes);
console.log(`${exercises.length} exercises, ${bytes.length} bytes`);

// Words after the script name are searched for, to try the result.
for (const question of process.argv.slice(2)) {
  const { data } = await embed(question, { pooling: 'mean', normalize: true });
  const close = row => data.reduce((sum, value, j) => sum + value * bytes[row * 384 + j], 0) / 320;
  const best = exercises
    .map((e, i) => ({ name: e.name, score: Math.max(close(i * 3), close(i * 3 + 1), close(i * 3 + 2)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  console.log(`\n${question}\n  ${best.map(b => `${b.name} ${b.score.toFixed(2)}`).join(', ')}`);
}
