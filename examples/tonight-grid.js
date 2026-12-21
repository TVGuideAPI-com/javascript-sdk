// Prime time tonight on every channel in a country, from 8 pm local time, shown in the viewer's zone.
// Run: TVG_KEY=tvg_live_... node examples/tonight-grid.js US 20
// Docs: https://tvguideapi.com/documentation/countries-country-tonight
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI();
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit' });
for (const ch of await tvg.countryTonight(process.argv[2] ?? 'US', { from_hour: Number(process.argv[3] ?? 20) })) {
  console.log(ch.name ?? ch.channel);
  for (const slot of (ch.slots ?? []).slice(0, 4)) console.log('  ', fmt.format(new Date(slot.start)), slot.title);
}
