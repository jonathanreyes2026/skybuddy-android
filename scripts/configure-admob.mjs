import fs from 'node:fs';

const testIds = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917'
};

const defaultIds = {
  appId: 'ca-app-pub-7829911765906889~4367721387',
  bannerId: 'ca-app-pub-7829911765906889/2677806510',
  interstitialId: 'ca-app-pub-7829911765906889/9490626879',
  rewardedId: 'ca-app-pub-7829911765906889/7833609477'
};

const suppliedIds = {
  appId: process.env.ADMOB_APP_ID?.trim() ?? '',
  bannerId: process.env.ADMOB_BANNER_ID?.trim() ?? '',
  interstitialId: process.env.ADMOB_INTERSTITIAL_ID?.trim() ?? '',
  rewardedId: process.env.ADMOB_REWARDED_ID?.trim() ?? ''
};
const anyIdsSupplied = Object.values(suppliedIds).some(Boolean);
const allIdsSupplied = Object.values(suppliedIds).every(Boolean);

if (anyIdsSupplied && !allIdsSupplied) {
  throw new Error('Define all four AdMob repository variables together, or leave all four empty to use the configured production IDs.');
}

const ids = allIdsSupplied ? suppliedIds : defaultIds;
const isAllTestIds = Object.keys(testIds).every((key) => ids[key] === testIds[key]);
const hasMixedTestAndProductionIds = Object.keys(testIds).some((key) => ids[key] === testIds[key]) && !isAllTestIds;
if (hasMixedTestAndProductionIds) {
  throw new Error('Do not mix Google test IDs with production AdMob IDs.');
}

if (!/^ca-app-pub-\d+~\d+$/.test(ids.appId)) {
  throw new Error('ADMOB_APP_ID must have the Google AdMob app ID format ca-app-pub-…~….');
}
for (const key of ['bannerId', 'interstitialId', 'rewardedId']) {
  if (!/^ca-app-pub-\d+\/\d+$/.test(ids[key])) {
    throw new Error(`${key} must have the Google AdMob ad-unit format ca-app-pub-…/….`);
  }
}

const publisherIds = new Set(
  Object.values(ids).map((value) => value.match(/^ca-app-pub-(\d+)/)[1])
);
if (publisherIds.size !== 1) {
  throw new Error('The app ID and all ad-unit IDs must belong to the same AdMob publisher.');
}

const testMode = isAllTestIds;

function updateJsConfig(filePath) {
  let source = fs.readFileSync(filePath, 'utf8');
  for (const [key, value] of Object.entries({ testMode, ...ids })) {
    const pattern = new RegExp(`(^\\s*${key}:\\s*)(?:true|false|'[^'\\r\\n]*')(?=,?$)`, 'gm');
    const matches = source.match(pattern) ?? [];
    if (matches.length !== 1) {
      throw new Error(`Expected exactly one ${key} property in ${filePath}, found ${matches.length}.`);
    }
    const serialized = typeof value === 'boolean' ? String(value) : `'${value}'`;
    source = source.replace(pattern, `$1${serialized}`);
  }
  if (filePath === 'www/index.html') {
    const previewPattern = /(<div class="ad-id-chip" id="adPreviewUnit">)[^<]*(<\/div>)/g;
    const previewMatches = [...source.matchAll(previewPattern)];
    if (previewMatches.length !== 1) {
      throw new Error(`Expected exactly one rewarded ad preview ID in ${filePath}, found ${previewMatches.length}.`);
    }
    source = source.replace(previewPattern, `$1${ids.rewardedId}$2`);
  }
  fs.writeFileSync(filePath, source);
}

updateJsConfig('www/index.html');
updateJsConfig('src/admob-config.js');

const capacitorConfigPath = 'capacitor.config.json';
const capacitorConfig = JSON.parse(fs.readFileSync(capacitorConfigPath, 'utf8'));
if (!capacitorConfig.plugins?.AdMob) {
  throw new Error(`Missing plugins.Admob configuration in ${capacitorConfigPath}.`);
}
capacitorConfig.plugins.AdMob.initializeForTesting = testMode;
fs.writeFileSync(capacitorConfigPath, `${JSON.stringify(capacitorConfig, null, 2)}\n`);

const manifestPath = 'android-snippets/AndroidManifest.xml';
let manifest = fs.readFileSync(manifestPath, 'utf8');
const appIdPattern = /(<meta-data\b(?=[^>]*android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID")[^>]*android:value=")[^"]+("[^>]*\/?\s*>)/gs;
const manifestMatches = manifest.match(appIdPattern) ?? [];
if (manifestMatches.length !== 1) {
  throw new Error(`Expected exactly one AdMob APPLICATION_ID in ${manifestPath}, found ${manifestMatches.length}.`);
}
manifest = manifest.replace(appIdPattern, `$1${ids.appId}$2`);
fs.writeFileSync(manifestPath, manifest);

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `app_id=${ids.appId}\n`);
}
console.log(`AdMob configured in ${testMode ? 'Google test mode' : 'production mode'}.`);
