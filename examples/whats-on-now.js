// What is on now on every channel in a country, in one call.
// Run: TVG_KEY=tvg_live_... node examples/whats-on-now.js GB
// Docs: https://tvguideapi.com/documentation/countries-country-now
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI();
for (const row of await tvg.countryNow(process.argv[2] ?? 'GB')) {
  if (!row.now) continue;
  console.log(`${String(row.name ?? row.channel).padEnd(28)} ${row.now.title.padEnd(40)} ${Math.round(100 * (row.now.progress ?? 0))}%  then ${row.next?.title ?? ''}`);
}
