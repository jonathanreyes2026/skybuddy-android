import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'www/index.html'), 'utf8');
const configScript = fs.readFileSync(path.join(root, 'www/js/config.js'), 'utf8');
const admobScript = fs.readFileSync(path.join(root, 'www/js/admob.js'), 'utf8');
const dataScript = fs.readFileSync(path.join(root, 'www/js/data.js'), 'utf8');
const gameScript = fs.readFileSync(path.join(root, 'www/js/game.js'), 'utf8');
const admobConfig = fs.readFileSync(path.join(root, 'src/admob-config.js'), 'utf8');
const androidManifest = fs.readFileSync(path.join(root, 'android-snippets/AndroidManifest.xml'), 'utf8');
const scripts = [configScript, admobScript, dataScript, gameScript].join('\n');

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

test('the modular JavaScript files are loaded in dependency order and parse', () => {
  const modulePaths = ['config.js', 'admob.js', 'data.js', 'game.js'];
  const scriptTags = [...html.matchAll(/<script src="js\/([^"]+)"><\/script>/g)].map((match) => match[1]);
  assert.deepEqual(scriptTags, modulePaths);
  assert.doesNotThrow(() => new vm.Script(scripts, { filename: 'www/js/*.js' }));
});

test('all original buddies remain and six reference-inspired buddies are added', () => {
  const characters = dataScript.match(/const CHARS = \[([\s\S]*?)\n    \];/)?.[1];
  assert.ok(characters);
  const ids = [...characters.matchAll(/id: '([^']+)'/g)].map((match) => match[1]);
  for (const id of ['tigris', 'pio', 'lumina', 'cyber', 'draco', 'mystery']) assert.ok(ids.includes(id), id);
  for (const id of ['fenix', 'hielo', 'arcoiris', 'galaxia', 'leon', 'aqua']) assert.ok(ids.includes(id), id);
  assert.equal(ids.length, 13);
  assert.match(dataScript, /unlockedChars: \['skybuddy', 'tigris', 'pio', 'lumina'\]/);
});

test('save migration preserves the key and merges stored data with defaults', () => {
  assert.match(configScript, /storageKey: 'sky_buddy_admob_v7'/);
  assert.match(gameScript, /\{ \.\.\.defaultState, \.\.\.JSON\.parse\(raw\) \}/);
  for (const field of ['coins', 'gems', 'bestScore', 'unlockedWorlds', 'unlockedChars', 'claimedChallenges', 'claimedAchievements', 'totalRuns']) {
    assert.match(dataScript, new RegExp(`\\b${field}:`), `Expected default saved field ${field}`);
  }
});

test('starting flights counts attempts and ending flights records earned collectibles', () => {
  assert.match(extractFunction('startRun'), /state\.totalRuns\s*\+=\s*1/);
  assert.match(extractFunction('finishRun'), /state\.coins\s*\+=\s*runCoins/);
  assert.match(extractFunction('finishRun'), /state\.gems\s*\+=\s*runGems/);
});

test('wind pulse and flight controls remain wired without spending currency', () => {
  assert.match(html, /id="pulseBtn"/);
  assert.match(gameScript, /canvas\.addEventListener\('pointerdown'.*flap\(\)/);
  assert.match(gameScript, /pulseBtn\.addEventListener\('pointerdown'.*triggerWindPulse\(\)/);
  assert.match(gameScript, /e\.code === 'ShiftLeft'[\s\S]*?triggerWindPulse\(\)/);
  assert.match(gameScript, /e\.code === 'KeyX'\)/);
  assert.doesNotMatch(extractFunction('triggerWindPulse'), /spend\(|state\.(?:coins|gems)\s*[-+]=/);
});

test('all production AdMob identifiers remain unchanged', () => {
  const ids = [
    'ca-app-pub-7829911765906889~4367721387',
    'ca-app-pub-7829911765906889/2677806510',
    'ca-app-pub-7829911765906889/9490626879',
    'ca-app-pub-7829911765906889/7833609477'
  ];
  for (const id of ids) {
    assert.ok(configScript.includes(id), `Missing ${id} from the modular AdMob config`);
    assert.ok(admobConfig.includes(id), `Missing ${id} from the AdMob config`);
  }
  assert.ok(androidManifest.includes(ids[0]), 'Missing the AdMob app ID from the Android manifest');
});
