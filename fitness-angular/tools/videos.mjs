/**
 * Finds YouTube videos for exercises that have none and saves up to three each
 * in src/assets/data/exercises.json. One search uses one request of the quota.
 *
 *   RAPIDAPI_KEY=... node tools/videos.mjs [--cache folder] [--limit 100] [exercise-id ...]
 *
 * The key is for "YouTube Search and Download" on RapidAPI and must stay out
 * of the repository. A video is kept only if its title names the exercise,
 * without a word that makes it a different one, and it can still be embedded.
 * Results in the cache folder are reused for other exercises at no cost.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const HOST = 'youtube-search-and-download.p.rapidapi.com';
const FILE = new URL('../src/assets/data/exercises.json', import.meta.url);

const args = process.argv.slice(2);
const option = name => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? undefined : args.splice(at, 2)[1];
};
const cache = option('cache');
const limit = Number(option('limit') ?? 100);
const wanted = args;

/** Different spellings of the same thing, written one way. */
const SPELLINGS = [
  [/&/g, ' and '], [/['’]/g, ''],
  [/push ?-?ups?/g, 'pushup'], [/pull ?-?ups?/g, 'pullup'], [/chin ?-?ups?/g, 'chinup'], [/sit ?-?ups?/g, 'situp'],
  [/step ?-?ups?/g, 'stepup'], [/get ?-?ups?/g, 'getup'], [/muscle ?-?ups?/g, 'muscleup'],
  [/pull ?-?downs?/g, 'pulldown'], [/(push|press) ?-?downs?/g, 'pushdown'], [/dead ?lifts?/g, 'deadlift'],
  [/\brdl\b/g, 'romanian deadlift'], [/\bfl(yes|ies|ye|ys)\b/g, 'fly'], [/skull ?-?crushers?/g, 'skullcrusher'],
  [/kick ?-?backs?/g, 'kickback'], [/\bdb\b|dumbells?/g, 'dumbbell'], [/\bkb\b/g, 'kettlebell'], [/\bbb\b/g, 'barbell'],
  [/\b(one|single|1)[- ]arm(ed)?\b/g, 'onearm'], [/\b(one|single|1)[- ]leg(ged)?\b/g, 'oneleg'],
  [/\be-?z[- ]?(curl )?bar\b/g, 'ezbar'], [/t[- ]bar/g, 'tbar'], [/v[- ]bar/g, 'vbar'], [/foam roll(er|ing)?/g, 'foamroll'],
  [/med(icine)? ?ball/g, 'medball'], [/(stability|swiss|exercise|gym|physio) ?ball/g, 'exball'],
  [/bent[- ]over/g, 'bentover'], [/(close|narrow)[- ]grip/g, 'closegrip'], [/wide[- ]grip/g, 'widegrip'],
  [/reverse[- ]grip/g, 'reversegrip'], [/neutral[- ]grip/g, 'neutralgrip'], [/rear[- ]delt(oid)?s?/g, 'reardelt'],
  [/\babs?\b|abdominal/g, 'ab'], [/calves/g, 'calf'], [/\bbiceps?\b/g, 'bicep'], [/\btriceps?\b/g, 'tricep'],
];
const words = text => {
  let clean = text.toLowerCase();
  for (const [pattern, word] of SPELLINGS) clean = clean.replace(pattern, word);
  return clean
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(word => (word.length > 3 && /[^su]s$/.test(word) ? word.slice(0, -1) : word));
};

const SMALL = new Set('the a an to with on and of over in from for your at'.split(' '));
/** Words that turn a title into a different exercise when ours lacks them. */
const QUALIFIERS = new Set(
  ('onearm oneleg seated standing lying kneeling incline decline reverse reversegrip closegrip widegrip neutralgrip behind ' +
    'front side reardelt overhead cable barbell dumbbell kettlebell band banded machine smith ezbar tbar vbar landmine medball ' +
    'exball foamroll plate trx suspension suspended sled chain box bench deficit sumo romanian hang split jump alternating ' +
    'hammer cross double wall floor assisted weighted zottman preacher spider drag concentration bulgarian goblet hack ' +
    'lateral partner prone supine twist twisting rotation jerk snatch clean press squat curl row extension raise shrug lunge ' +
    'crunch stretch swing thruster walk pushup pullup deadlift fly dip').split(' ')
);
const POOR = /reaction|fail|prank|compilation|\bvs\b|versus|mistake|worst|stop doing|never do|challenge|\bday \d|(full|minute|min) workout|\d+ (best|exercises|ways|variations|tips)|top \d+/i;
const FOREIGN = /[^\x00-\u024f\u2010-\u2030\u20ac\u{1f000}-\u{1ffff}\u2600-\u27bf\ufe0f]/u;

const seconds = text => (text ?? '').split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
const views = text => {
  const [, number, unit] = /([\d.,]+)\s*([KMB]?)/i.exec(text ?? '') ?? [];
  return number ? parseFloat(number.replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[unit.toUpperCase()] ?? 1) : 0;
};

/** Videos that show this exercise, best first. */
function matches(exercise, pool) {
  const name = words(exercise.name).filter(word => !SMALL.has(word));
  const equipment = words(exercise.equipment);
  return pool
    .map(video => {
      const title = words(video.title);
      const length = seconds(video.lengthText);
      const extra = title.filter(word => QUALIFIERS.has(word) && !name.includes(word) && !equipment.includes(word));
      if (length < 8 || length > 900 || FOREIGN.test(video.title)) return null;
      if (extra.length || !name.every(word => title.includes(word))) return null;
      const score =
        Math.log10(1 + views(video.viewCountText)) * 0.6 +
        (length <= 420 ? 1 : 0) -
        (POOR.test(video.title) ? 3 : 0) -
        (title.length - name.length) * 0.15;
      return { video, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map(({ video }) => video);
}

async function search(name) {
  const query = /stretch|foam roll|swimming|circle/i.test(name) ? `${name} how to` : `${name} exercise proper form`;
  const reply = await fetch(`https://${HOST}/search?query=${encodeURIComponent(query)}`, {
    headers: { 'X-RapidAPI-Host': HOST, 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY },
    signal: AbortSignal.timeout(25000),
  });
  const left = Number(reply.headers.get('x-ratelimit-requests-remaining') ?? 0);
  if (!reply.ok) throw new Error(`The search answered ${reply.status}, ${left} requests left`);
  return { left, videos: ((await reply.json()).contents ?? []).filter(item => item.video).map(item => item.video) };
}

const embeddable = async id =>
  (await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`)).ok;

async function choose(exercise, pool) {
  for (const video of matches(exercise, pool)) {
    if (exercise.videos.length === 3) return;
    if (exercise.videos.some(({ id }) => id === video.videoId) || !(await embeddable(video.videoId))) continue;
    exercise.videos.push({
      id: video.videoId,
      title: video.title.trim(),
      channel: video.channelName ?? '',
      length: video.lengthText,
    });
  }
}

const exercises = JSON.parse(await readFile(FILE, 'utf8'));
const save = () => writeFile(FILE, `[\n${exercises.map(exercise => JSON.stringify(exercise)).join(',\n')}\n]\n`);
const pool = new Map();
const keep = videos => videos.forEach(video => video?.videoId && video.title && pool.set(video.videoId, video));
if (cache) {
  await mkdir(cache, { recursive: true });
  for (const file of await readdir(cache)) keep(JSON.parse(await readFile(join(cache, file), 'utf8')));
}

const missing = exercises.filter(({ videos }) => !videos.length);
await Promise.all(missing.map(exercise => choose(exercise, [...pool.values()])));

let asked = 0;
let left = Infinity;
if (process.env.RAPIDAPI_KEY) {
  const queue = missing.filter(({ id, videos }) => !videos.length && (!wanted.length || wanted.includes(id)));
  for (const exercise of queue) {
    // An earlier search may have found this one as well.
    await choose(exercise, [...pool.values()]);
    if (exercise.videos.length) continue;
    if (asked >= limit || left <= 1) break;
    try {
      const found = await search(exercise.name);
      asked++;
      left = found.left;
      keep(found.videos);
      if (cache) await writeFile(join(cache, `${exercise.id}.json`), JSON.stringify(found.videos));
      await choose(exercise, found.videos);
    } catch (error) {
      console.log(`${exercise.id}: ${error.message}`);
      if (/429|403/.test(error.message)) break;
    }
  }
  await Promise.all(missing.filter(({ videos }) => !videos.length).map(exercise => choose(exercise, [...pool.values()])));
}
await save();

const found = missing.filter(({ videos }) => videos.length);
for (const { name, videos } of found) console.log(`${name}: ${videos.map(({ title }) => title).join(' | ')}`);
console.log(`${asked} searches. ${found.length} exercises gained videos, ${missing.length - found.length} still have none.`);
