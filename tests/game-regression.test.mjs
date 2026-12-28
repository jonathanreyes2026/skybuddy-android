import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const admobConfig = fs.readFileSync(path.join(root, 'src/admob-config.js'), 'utf8');
const androidManifest = fs.readFileSync(path.join(root, 'android-snippets/AndroidManifest.xml'), 'utf8');
const gameScript = html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
assert.ok(gameScript, 'Expected the game script in www/index.html');

function extractFunction(name) {
  const start = gameScript.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Expected ${name}() in the game script`);
  const open = gameScript.indexOf('{', start);
  let depth = 0;
  for (let index = open; index < gameScript.length; index++) {
    if (gameScript[index] === '{') depth++;
    if (gameScript[index] === '}' && --depth === 0) return gameScript.slice(start, index + 1);
  }
  assert.fail(`Could not extract ${name}()`);
}

test('the integrated game JavaScript parses', () => {
  assert.doesNotThrow(() => new vm.Script(gameScript, { filename: 'www/index.html' }));
});

test('all original buddies remain and six reference-inspired buddies are added', () => {
  const characters = gameScript.match(/const CHARS = \[([\s\S]*?)\n    \];/)?.[1];
  assert.ok(characters);
  const ids = [...characters.matchAll(/id: '([^']+)'/g)].map((match) => match[1]);
  for (const id of ['tigris', 'pio', 'lumina', 'cyber', 'draco', 'mystery']) assert.ok(ids.includes(id), id);
  for (const id of ['fenix', 'hielo', 'arcoiris', 'galaxia', 'leon', 'aqua']) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 12);
  assert.match(gameScript, /unlockedChars: \['tigris', 'pio', 'lumina'\]/);
});

test('save migration keeps the existing key and merges new mission data', () => {
  assert.match(gameScript, /const STORAGE_KEY = 'sky_buddy_admob_v7'/);
  assert.match(gameScript, /\{ \.\.\.defaultState, \.\.\.JSON\.parse\(raw\) \}/);
  for (const field of ['coins', 'gems', 'bestScore', 'unlockedWorlds', 'unlockedChars', 'claimedChallenges', 'claimedAchievements', 'totalRuns']) {
    assert.match(gameScript, new RegExp(`\\b${field}:`), `Expected saved field ${field}`);
  }
});

test('daily and weekly flight goals count completed flights, not attempts', () => {
  assert.doesNotMatch(extractFunction('startRun'), /totalCompletedRuns\s*\+=/);
  assert.match(extractFunction('finishRun'), /state\.totalCompletedRuns\s*=\s*\(state\.totalCompletedRuns\s*\|\|\s*0\)\s*\+\s*1/);
  assert.match(gameScript, /prog: state\.totalCompletedRuns - dailyStart\.totalCompletedRuns/);
  assert.match(gameScript, /prog: state\.totalCompletedRuns - weeklyStart\.totalCompletedRuns/);
});

test('daily and weekly missions reset only their own claim window', () => {
  let now = new Date(2026, 11, 28, 12).getTime();
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
  }
  const context = vm.createContext({ Date: FixedDate });
  const helpers = ['getLocalDayKey', 'getLocalWeekKey', 'captureMissionStart', 'ensureMissionPeriods']
    .map(extractFunction).join('\n');
  vm.runInContext(`${helpers}\nglobalThis.resetMissionPeriods = ensureMissionPeriods;`, context);
  context.state = {
    totalRuns: 7, totalCompletedRuns: 3, totalPulses: 4, totalCoinsEarned: 90, totalPowerUses: 2, bestScore: 12,
    dailyMissionDate: '', weeklyMissionDate: '',
    dailyMissionStart: null, weeklyMissionStart: null,
    dailyMissionBest: 0, weeklyMissionBest: 0,
    claimedDailyMissions: ['old-daily'], claimedWeeklyMissions: ['old-weekly']
  };

  context.resetMissionPeriods();
  assert.equal(context.state.dailyMissionDate, '2026-12-28');
  assert.equal(context.state.weeklyMissionDate, '2026-12-28');
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.dailyMissionStart)), {
    totalRuns: 7, totalCompletedRuns: 3, totalPulses: 4, totalCoinsEarned: 90, totalPowerUses: 2, bestScore: 12
  });
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.claimedWeeklyMissions)), []);

  context.state.claimedDailyMissions.push('today');
  context.state.claimedWeeklyMissions.push('this-week');
  context.state.totalRuns = 9;
  context.state.totalCompletedRuns = 4;
  now = new Date(2026, 11, 29, 12).getTime();
  context.resetMissionPeriods();
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.claimedDailyMissions)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.claimedWeeklyMissions)), ['this-week']);
  assert.equal(context.state.dailyMissionStart.totalCompletedRuns, 4);

  now = new Date(2027, 0, 4, 12).getTime();
  context.resetMissionPeriods();
  assert.equal(context.state.weeklyMissionDate, '2027-01-04');
  assert.deepEqual(JSON.parse(JSON.stringify(context.state.claimedWeeklyMissions)), []);
  assert.equal(context.state.weeklyMissionStart.totalCompletedRuns, 4);
});

test('magnet, shield and turbo are wired without spending currency; original controls remain', () => {
  for (const id of ['magnetBtn', 'shieldBtn', 'turboBtn']) assert.match(html, new RegExp(`id="${id}"`));
  for (const key of ['magnet', 'shield', 'turbo']) assert.match(gameScript, new RegExp(`activatePower\\('${key}'\\)`));
  assert.doesNotMatch(extractFunction('activatePower'), /spend\(|state\.(?:coins|gems)\s*[-+]=/);
  assert.match(gameScript, /canvas\.addEventListener\('pointerdown'.*flap\(\)/);
  assert.match(gameScript, /e\.code === 'ShiftLeft'[\s\S]*?triggerWindPulse\(\)/);
  assert.match(gameScript, /e\.code === 'KeyX'/);
  assert.match(gameScript, /triggerWindPulse\(\)/);
});

test('all production AdMob identifiers remain unchanged', () => {
  const ids = [
    'ca-app-pub-7829911765906889~4367721387',
    'ca-app-pub-7829911765906889/2677806510',
    'ca-app-pub-7829911765906889/9490626879',
    'ca-app-pub-7829911765906889/7833609477'
  ];
  for (const id of ids) {
    assert.ok(html.includes(id), `Missing ${id} from the game HTML`);
    assert.ok(admobConfig.includes(id), `Missing ${id} from the AdMob config`);
  }
  assert.ok(androidManifest.includes(ids[0]), 'Missing the AdMob app ID from the Android manifest');
});
