// Football on TV in a country this week, with every channel that shows each match live.
// Run: TVG_KEY=tvg_live_... node examples/sport-on-tv.js GB football
// Docs: https://tvguideapi.com/documentation/events and https://tvguideapi.com/documentation/events-id-broadcasts
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI();
const day = (ahead) => new Date(Date.now() + ahead * 864e5).toISOString().slice(0, 10);
const [country = 'GB', sport = 'football'] = process.argv.slice(2);
for await (const e of tvg.paginate('/v1/events', { country, sport, from: day(0), to: day(7), include: 'broadcasts' })) {
  const live = new Set((e.broadcasts ?? []).filter((b) => b.status === 'live').map((b) => b.channel_name));
  console.log(e.start.slice(0, 16), e.name.padEnd(45), (e.league?.name ?? '').padEnd(25), [...live].join(', '));
}
