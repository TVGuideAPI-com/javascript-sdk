// Football on TV in a country this week, with every channel showing each match and whether it is live.
// Run: TVG_KEY=tvg_live_... node examples/sport-on-tv.js GB football
// Docs: https://tvguideapi.com/documentation/events and https://tvguideapi.com/documentation/events-id-broadcasts
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI();
for (const e of await tvg.events({ country: process.argv[2] ?? 'GB', sport: process.argv[3] ?? 'football', days: 7 })) {
  const on = (e.channels ?? e.broadcasts ?? []).map((b) => (b.channel ?? b.name) + (String(b.kind ?? '').includes('live') ? ' (live)' : ''));
  console.log(e.start.slice(0, 16), e.name.padEnd(45), String(e.league ?? '').padEnd(25), on.join(', '));
}
