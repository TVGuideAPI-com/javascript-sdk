# TV Guide API for JavaScript and TypeScript

[![npm](https://img.shields.io/badge/npm-tvguideapi-cb3837)](https://www.npmjs.com/package/tvguideapi)
[![Node](https://img.shields.io/badge/node-18%2B-339933)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/types-included-3178c6)](src/index.d.ts)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-22c55e)](LICENSE)
[![API status](https://img.shields.io/badge/API-status-1f5bff)](https://tvguideapi.com/status)

The official JavaScript and TypeScript client for the [TV Guide API](https://tvguideapi.com): worldwide TV listings for 250 countries, what is on now on every channel, sport on TV with where to watch it, show and episode data, and schedule history back to 2010, all as clean JSON with every time in UTC.

- [Get a free key](https://tvguideapi.com/account) (no card)
- [Read the documentation](https://tvguideapi.com/documentation)
- [See the plans](https://tvguideapi.com/pricing)
- [Browse the guide country by country](https://tvguideapi.com/coverage)

```js
import { TVGuideAPI } from 'tvguideapi';

const tvg = new TVGuideAPI(); // reads TVG_KEY from the environment

for (const row of await tvg.countryNow('GB')) {
  console.log(row.name, row.now?.title);
}
```

## Contents

- [Why the TV Guide API](#why-the-tv-guide-api)
- [Install](#install)
- [Your key](#your-key)
- [Quick start](#quick-start)
- [What is on now and tonight](#what-is-on-now-and-tonight)
- [Channels and schedules](#channels-and-schedules)
- [Countries](#countries)
- [Sport on TV](#sport-on-tv)
- [Shows and episodes](#shows-and-episodes)
- [The archive](#the-archive)
- [XMLTV and bulk files](#xmltv-and-bulk-files)
- [Keeping your copy in step](#keeping-your-copy-in-step)
- [Webhooks](#webhooks)
- [Paging](#paging)
- [Times and days](#times-and-days)
- [Errors and limits](#errors-and-limits)
- [Every method](#every-method)
- [TV guides by country](#tv-guides-by-country)
- [For AI agents](#for-ai-agents)
- [Support](#support)

## Why the TV Guide API

- 250 countries and tens of thousands of channels, from broadcasters' own guides, open XMLTV sources and our own collectors, joined to one channel registry. See [coverage by country](https://tvguideapi.com/coverage).
- Every listing checked against the other feeds for the same channel, with shifted clocks put right and the confidence said on each slot.
- Programmes joined to their show and episode (season, number, episode name, first air date, cast), so a slot is more than a title.
- Sport on TV: fixtures found in every country's guides, with every channel showing each match and whether it is live.
- An archive of past schedules back to 2010 for the channels we hold history for, with the same fields as today.
- XMLTV files and nightly bulk exports, a change feed, webhooks and an [MCP server](https://tvguideapi.com/mcp) for AI agents.

## Install

```bash
npm install tvguideapi
```

Node 18 or later, Deno, Bun, Cloudflare Workers and other edge runtimes. No dependencies: it uses the built-in `fetch` and Web Crypto. TypeScript types are included.

In a browser the client works too, but your key would be visible to every visitor: call the API from your own server and pass the results on.

## Your key

Sign in at [tvguideapi.com/account](https://tvguideapi.com/account) for a free key. The free key reads yesterday's schedules in full, every channel list and the coverage figures, so you can build before you pay. The [paid plans](https://tvguideapi.com/pricing) add today, now and next, the days ahead, sport on TV, the change feed, XMLTV files and the archive.

Keep the key out of your code:

```bash
export TVG_KEY=tvg_live_xxxxxxxx
```

`new TVGuideAPI()` reads `TVG_KEY` by itself on Node, Deno and Bun, or pass the key: `new TVGuideAPI('tvg_live_...')`. The client sends it as `Authorization: Bearer <key>`. Never put a key in a URL: the API refuses it there.

## Quick start

```js
import { TVGuideAPI } from 'tvguideapi';

const tvg = new TVGuideAPI();

// every channel in the United Kingdom, in the order its own guides list them
const channels = await tvg.countryChannels('GB');
console.log(channels.data.length, 'channels');

// one channel's day
const [bbc] = (await tvg.searchChannels('BBC One', { country: 'GB' })).data;
for (const slot of await tvg.schedule(bbc.id, { date: '2026-12-24' })) {
  console.log(slot.start.slice(11, 16), slot.title);
}
```

Every method returns a `Response`:

| Property | What it holds |
|---|---|
| `.data` | the answer: a list or one object |
| `.meta` | `count`, `next` (the cursor for the next page) and `took_ms` |
| `.rateLimit` | `limit`, `remaining`, `reset` and `quotaRemaining` from the headers |
| `.status`, `.headers` | the HTTP status and headers |

A `Response` can be looped over with `for...of`; `.next` is the next page's cursor.

## What is on now and tonight

```js
// now and next on every channel in a country, in one call
const now = await tvg.countryNow('US');

// prime time tonight from 8 pm local time
const tonight = await tvg.countryTonight('US', { from_hour: 20 });

// now and next on chosen channels
await tvg.now({ channels: ['ch_32gwq228', 'ch_9kq2rtl1'] });
await tvg.channelNow('ch_32gwq228');
await tvg.channelNext('ch_32gwq228', { count: 5 });

// programmes airing live, and new series and season premieres
await tvg.live({ country: 'GB' });
await tvg.premieres({ country: 'GB', days: 7 });
```

Docs: [country now](https://tvguideapi.com/documentation/countries-country-now), [tonight](https://tvguideapi.com/documentation/countries-country-tonight), [now](https://tvguideapi.com/documentation/now), [next](https://tvguideapi.com/documentation/next), [channel now](https://tvguideapi.com/documentation/channels-id-now), [live](https://tvguideapi.com/documentation/live), [premieres](https://tvguideapi.com/documentation/premieres).

## Channels and schedules

```js
await tvg.channels({ country: 'DE', category: 'sports' });
await tvg.searchChannels('Sky Sports');
await tvg.channel('ch_32gwq228');

// a day cut at midnight in the zone you give; the times in the answer stay UTC
await tvg.schedule('ch_32gwq228', { date: '2026-12-24', tz: 'Europe/Zagreb' });

// a grid for up to 50 channels over a window you choose
await tvg.guide({ channels: 'ch_32gwq228,ch_9kq2rtl1', from: '2026-12-24T18:00:00Z', to: '2026-12-24T23:00:00Z' });

// where a channel can be watched free (official players and FAST services)
await tvg.freeView('ch_32gwq228');

// search every listing by words
await tvg.searchListings('christmas special', { country: 'GB' });
```

Docs: [channels](https://tvguideapi.com/documentation/channels), [find a channel](https://tvguideapi.com/documentation/channels-search), [a channel](https://tvguideapi.com/documentation/channels-id), [schedule](https://tvguideapi.com/documentation/channels-id-schedule), [guide grid](https://tvguideapi.com/documentation/guide), [free view](https://tvguideapi.com/documentation/channels-id-free-view), [listing search](https://tvguideapi.com/documentation/listings-search), [one listing](https://tvguideapi.com/documentation/listings-id).

## Countries

```js
await tvg.countries();                // every country with its channel counts
await tvg.country('FR');              // one country and how full its data is
await tvg.countryChannels('FR');      // its channels
await tvg.countryCoverage('FR');      // share of programmes with a description, category, episode and more
```

Docs: [countries](https://tvguideapi.com/documentation/countries), [a country](https://tvguideapi.com/documentation/countries-country), [country channels](https://tvguideapi.com/documentation/countries-country-channels), [coverage](https://tvguideapi.com/documentation/countries-country-coverage). Every country has its own guide page with what is on now, sport this week and the endpoints filled in for it: see [TV guides by country](#tv-guides-by-country).

## Sport on TV

```js
// football on TV in the UK this week, with every channel showing each match
for (const e of await tvg.events({ country: 'GB', sport: 'football', days: 7 })) {
  const who = await tvg.eventBroadcasts(e.id, { country: 'GB' });
}

await tvg.liveEvents({ country: 'US' });
await tvg.upcomingEvents({ sport: 'basketball' });
await tvg.sports();
await tvg.leagues({ sport: 'football' });

// who holds a competition's rights, by country and season
await tvg.rights('Premier League', { country: 'TH' });

// for bars and venues: what to put on the screens tonight, live first
await tvg.venueTonight('GB');
await tvg.venueWeek('GB');
```

Docs: [events](https://tvguideapi.com/documentation/events), [an event](https://tvguideapi.com/documentation/events-id), [where to watch it](https://tvguideapi.com/documentation/events-id-broadcasts), [live](https://tvguideapi.com/documentation/events-live), [upcoming](https://tvguideapi.com/documentation/events-upcoming), [replays](https://tvguideapi.com/documentation/events-id-replays), [sports](https://tvguideapi.com/documentation/sports), [leagues](https://tvguideapi.com/documentation/leagues), [league events](https://tvguideapi.com/documentation/leagues-id-events), [team events](https://tvguideapi.com/documentation/teams-id-events), [rights](https://tvguideapi.com/documentation/rights), [venue tonight](https://tvguideapi.com/documentation/venue-tonight), [venue week](https://tvguideapi.com/documentation/venue-week).

## Shows and episodes

```js
const [show] = (await tvg.searchShows('EastEnders')).data;
await tvg.show(show.id);
await tvg.showEpisodes(show.id);
await tvg.showCast(show.id);
await tvg.showAirings(show.id);   // where and when it airs next, every channel and country
await tvg.episode('ep_123');
await tvg.episodeAirings('ep_123');
await tvg.networks({ country: 'GB' });
await tvg.streaming();
```

A listing joined to its show carries `show` and `episode` objects with season, number, episode name and first air date; `episode.matched_by` says how the join was made.

Docs: [find a show](https://tvguideapi.com/documentation/shows-search), [a show](https://tvguideapi.com/documentation/shows-id), [episodes](https://tvguideapi.com/documentation/shows-id-episodes), [cast](https://tvguideapi.com/documentation/shows-id-cast), [airings](https://tvguideapi.com/documentation/shows-id-airings), [an episode](https://tvguideapi.com/documentation/episodes-id), [episode airings](https://tvguideapi.com/documentation/episodes-id-airings), [networks](https://tvguideapi.com/documentation/networks), [network shows](https://tvguideapi.com/documentation/networks-id-shows), [streaming services](https://tvguideapi.com/documentation/streaming).

## The archive

On the Archive plan, any channel's past schedules over any window of up to 31 days, with the same fields as today:

```js
await tvg.history('ch_32gwq228', '2015-12-24', '2015-12-26');

// every past airing of a show
await tvg.showHistory('show_4821');
```

Docs: [channel history](https://tvguideapi.com/documentation/channels-id-history), [show history](https://tvguideapi.com/documentation/shows-id-history). How far back each country goes is on its [coverage page](https://tvguideapi.com/coverage).

## XMLTV and bulk files

```js
import { writeFile } from 'node:fs/promises';

// a country or a set of channels as an XMLTV file, up to 14 days ahead
await writeFile('guide.xml', await tvg.xmltv({ country: 'GB', days: 7 }));

// the nightly files: JSON lines per country and one world file (Complete plan)
await tvg.exports();
await writeFile('GB.jsonl.gz', await tvg.exportFile('2026-12-21', 'GB.jsonl.gz'));
```

The XMLTV file works in Kodi, Plex, Jellyfin, Channels DVR, TiviMate and any IPTV player that reads XMLTV.

Docs: [XMLTV](https://tvguideapi.com/documentation/xmltv), [exports](https://tvguideapi.com/documentation/exports), [one export file](https://tvguideapi.com/documentation/exports-day-file).

## Keeping your copy in step

Read every listing that moved, appeared or went since a time you give, instead of downloading the guide again:

```js
for await (const change of tvg.paginate('/v1/changes', { since: lastRun, country: 'GB' })) {
  // apply it to your own store
}
```

Docs: [changes](https://tvguideapi.com/documentation/changes). A full example is in [examples/keep-in-sync.js](examples/keep-in-sync.js).

## Webhooks

Register a URL and the API calls it when a followed show, channel or event changes:

```js
const hook = await tvg.createWebhook('https://example.com/tv-hook', ['listing.changed'], { channels: ['ch_32gwq228'] });
await tvg.testWebhook(hook.data.id);
```

Check every call is ours before acting on it. Each call carries `X-TVG-Signature: t=<time>,v1=<hmac>`:

```js
import { verifyWebhook } from 'tvguideapi';

// in your handler, with the raw request body (not the parsed JSON)
if (!(await verifyWebhook(rawBody, req.headers['x-tvg-signature'], process.env.TVG_WEBHOOK_SECRET))) {
  return res.status(401).end();
}
```

Docs: [webhooks](https://tvguideapi.com/documentation/webhooks), [register one](https://tvguideapi.com/documentation/post-webhooks), [the events sent](https://tvguideapi.com/documentation/webhook-events).

A receiver on Node's own http server is in [examples/webhook-receiver.js](examples/webhook-receiver.js).

## Paging

Long answers come in pages. `paginate()` follows `meta.next` for you and yields every item:

```js
for await (const channel of tvg.paginate('/v1/countries/US/channels', { limit: 500 })) {
  console.log(channel.name);
}
```

Ask for only the fields you need with `fields`, for example `{ fields: 'start,title,episode' }`. Docs: [paging and fields](https://tvguideapi.com/documentation/paging).

## Times and days

Every time in every answer is UTC, written as `2026-12-24T19:00:00Z`. Where a day matters, pass `tz` as an IANA zone (`Europe/London`, `America/New_York`) and the day is cut at that zone's midnight; the times in the answer stay UTC. Docs: [times and days](https://tvguideapi.com/documentation/times-and-days).

## Errors and limits

Each error is its own exception, all extending `ApiError`, which carries the API's `code`, the HTTP `status`, the `message` and `retryAfter`:

| Exception | When | Code |
|---|---|---|
| `AuthenticationError` | key missing or not valid | `unauthorized` |
| `UpgradeRequiredError` | the call needs a higher plan | `upgrade_required` |
| `NotFoundError` | no channel, show, episode or event with that id | `not_found` |
| `RateLimitError` | too many calls a minute or at once, or the day's or month's quota used | `rate_limited`, `too_many_at_once`, `quota_exceeded` |
| `ValidationError` | a parameter is wrong or unknown | `bad_request`, `unknown_parameter` |

A `429` or a server error is tried again up to twice, after the wait the API asks for. Change it with `new TVGuideAPI(key, { retries: 0 })`. Your limits per plan are on the [pricing page](https://tvguideapi.com/pricing), and `tvg.usage()` gives your calls today and this month.

```js
import { UpgradeRequiredError } from 'tvguideapi';

try {
  await tvg.countryNow('GB');
} catch (e) {
  if (e instanceof UpgradeRequiredError) {
    // the free key reads yesterday: today needs a paid plan
  } else throw e;
}
```

## Every method

Every method returns a promise. `params` is always optional and the last argument.

| Method | Endpoint | Docs |
|---|---|---|
| `channels(params)` | `GET /v1/channels` | [docs](https://tvguideapi.com/documentation/channels) |
| `searchChannels(q, params)` | `GET /v1/channels/search` | [docs](https://tvguideapi.com/documentation/channels-search) |
| `channel(id, params)` | `GET /v1/channels/{id}` | [docs](https://tvguideapi.com/documentation/channels-id) |
| `schedule(id, params)` | `GET /v1/channels/{id}/schedule` | [docs](https://tvguideapi.com/documentation/channels-id-schedule) |
| `channelNow(id, params)` | `GET /v1/channels/{id}/now` | [docs](https://tvguideapi.com/documentation/channels-id-now) |
| `channelNext(id, params)` | `GET /v1/channels/{id}/next` | [docs](https://tvguideapi.com/documentation/channels-id-next) |
| `freeView(id, params)` | `GET /v1/channels/{id}/free-view` | [docs](https://tvguideapi.com/documentation/channels-id-free-view) |
| `history(id, from, to, params)` | `GET /v1/channels/{id}/history` | [docs](https://tvguideapi.com/documentation/channels-id-history) |
| `countries(params)` | `GET /v1/countries` | [docs](https://tvguideapi.com/documentation/countries) |
| `country(cc, params)` | `GET /v1/countries/{cc}` | [docs](https://tvguideapi.com/documentation/countries-country) |
| `countryChannels(cc, params)` | `GET /v1/countries/{cc}/channels` | [docs](https://tvguideapi.com/documentation/countries-country-channels) |
| `countryNow(cc, params)` | `GET /v1/countries/{cc}/now` | [docs](https://tvguideapi.com/documentation/countries-country-now) |
| `countryTonight(cc, params)` | `GET /v1/countries/{cc}/tonight` | [docs](https://tvguideapi.com/documentation/countries-country-tonight) |
| `countryCoverage(cc, params)` | `GET /v1/countries/{cc}/coverage` | [docs](https://tvguideapi.com/documentation/countries-country-coverage) |
| `guide(params)` | `GET /v1/guide` | [docs](https://tvguideapi.com/documentation/guide) |
| `now(params)` | `GET /v1/now` | [docs](https://tvguideapi.com/documentation/now) |
| `nextUp(params)` | `GET /v1/next` | [docs](https://tvguideapi.com/documentation/next) |
| `listing(id, params)` | `GET /v1/listings/{id}` | [docs](https://tvguideapi.com/documentation/listings-id) |
| `searchListings(q, params)` | `GET /v1/listings/search` | [docs](https://tvguideapi.com/documentation/listings-search) |
| `premieres(params)` | `GET /v1/premieres` | [docs](https://tvguideapi.com/documentation/premieres) |
| `live(params)` | `GET /v1/live` | [docs](https://tvguideapi.com/documentation/live) |
| `changes(since, params)` | `GET /v1/changes` | [docs](https://tvguideapi.com/documentation/changes) |
| `exports(params)` | `GET /v1/exports` | [docs](https://tvguideapi.com/documentation/exports) |
| `searchShows(q, params)` | `GET /v1/shows/search` | [docs](https://tvguideapi.com/documentation/shows-search) |
| `show(id, params)` | `GET /v1/shows/{id}` | [docs](https://tvguideapi.com/documentation/shows-id) |
| `showEpisodes(id, params)` | `GET /v1/shows/{id}/episodes` | [docs](https://tvguideapi.com/documentation/shows-id-episodes) |
| `showCast(id, params)` | `GET /v1/shows/{id}/cast` | [docs](https://tvguideapi.com/documentation/shows-id-cast) |
| `showAirings(id, params)` | `GET /v1/shows/{id}/airings` | [docs](https://tvguideapi.com/documentation/shows-id-airings) |
| `showHistory(id, params)` | `GET /v1/shows/{id}/history` | [docs](https://tvguideapi.com/documentation/shows-id-history) |
| `episode(id, params)` | `GET /v1/episodes/{id}` | [docs](https://tvguideapi.com/documentation/episodes-id) |
| `episodeAirings(id, params)` | `GET /v1/episodes/{id}/airings` | [docs](https://tvguideapi.com/documentation/episodes-id-airings) |
| `streaming(params)` | `GET /v1/streaming` | [docs](https://tvguideapi.com/documentation/streaming) |
| `networks(params)` | `GET /v1/networks` | [docs](https://tvguideapi.com/documentation/networks) |
| `networkShows(id, params)` | `GET /v1/networks/{id}/shows` | [docs](https://tvguideapi.com/documentation/networks-id-shows) |
| `sports(params)` | `GET /v1/sports` | [docs](https://tvguideapi.com/documentation/sports) |
| `leagues(params)` | `GET /v1/leagues` | [docs](https://tvguideapi.com/documentation/leagues) |
| `leagueEvents(id, params)` | `GET /v1/leagues/{id}/events` | [docs](https://tvguideapi.com/documentation/leagues-id-events) |
| `events(params)` | `GET /v1/events` | [docs](https://tvguideapi.com/documentation/events) |
| `event(id, params)` | `GET /v1/events/{id}` | [docs](https://tvguideapi.com/documentation/events-id) |
| `eventBroadcasts(id, params)` | `GET /v1/events/{id}/broadcasts` | [docs](https://tvguideapi.com/documentation/events-id-broadcasts) |
| `liveEvents(params)` | `GET /v1/events/live` | [docs](https://tvguideapi.com/documentation/events-live) |
| `upcomingEvents(params)` | `GET /v1/events/upcoming` | [docs](https://tvguideapi.com/documentation/events-upcoming) |
| `eventReplays(id, params)` | `GET /v1/events/{id}/replays` | [docs](https://tvguideapi.com/documentation/events-id-replays) |
| `teamEvents(id, params)` | `GET /v1/teams/{id}/events` | [docs](https://tvguideapi.com/documentation/teams-id-events) |
| `rights(competition, params)` | `GET /v1/rights` | [docs](https://tvguideapi.com/documentation/rights) |
| `venueTonight(country, params)` | `GET /v1/venue/tonight` | [docs](https://tvguideapi.com/documentation/venue-tonight) |
| `venueWeek(country, params)` | `GET /v1/venue/week` | [docs](https://tvguideapi.com/documentation/venue-week) |
| `me(params)` | `GET /v1/me` | [docs](https://tvguideapi.com/documentation/me) |
| `usage(params)` | `GET /v1/usage` | [docs](https://tvguideapi.com/documentation/usage) |
| `status(params)` | `GET /v1/status` | [docs](https://tvguideapi.com/documentation/status) |
| `fields(params)` | `GET /v1/fields` | [docs](https://tvguideapi.com/documentation/fields) |
| `sources(params)` | `GET /v1/sources` | [docs](https://tvguideapi.com/documentation/sources) |
| `webhooks(params)` | `GET /v1/webhooks` | [docs](https://tvguideapi.com/documentation/webhooks) |
| `webhook(id, params)` | `GET /v1/webhooks/{id}` | [docs](https://tvguideapi.com/documentation/webhooks-id) |
| `deleteWebhook(id, params)` | `DELETE /v1/webhooks/{id}` | [docs](https://tvguideapi.com/documentation/delete-webhooks-id) |
| `testWebhook(id, params)` | `POST /v1/webhooks/{id}/test` | [docs](https://tvguideapi.com/documentation/post-webhooks-id-test) |
| `xmltv(params)` | `GET /v1/xmltv` | [docs](https://tvguideapi.com/documentation/xmltv) |
| `exportFile(day, file)` | `GET /v1/exports/{day}/{file}` | [docs](https://tvguideapi.com/documentation/exports-day-file) |
| `createWebhook(url, events, filter)` | `POST /v1/webhooks` | [docs](https://tvguideapi.com/documentation/post-webhooks) |
| `get(path, params)` | any GET path | |
| `paginate(path, params)` | any list, every page | [docs](https://tvguideapi.com/documentation/paging) |

The full specification is at [openapi.json](https://tvguideapi.com/openapi.json), and every change to the API is in the [changelog](https://tvguideapi.com/documentation/changelog).

## TV guides by country

Every country has its own TV guide page: what is on now, the channels and their owners, sport on TV this week with the channels showing it, and the API calls filled in for that country.

| Europe | Americas | Asia and Pacific | Middle East and Africa |
|---|---|---|---|
| [United Kingdom](https://tvguideapi.com/guide/united-kingdom) | [United States](https://tvguideapi.com/guide/united-states) | [Australia](https://tvguideapi.com/guide/australia) | [South Africa](https://tvguideapi.com/guide/south-africa) |
| [Ireland](https://tvguideapi.com/guide/ireland) | [Canada](https://tvguideapi.com/guide/canada) | [New Zealand](https://tvguideapi.com/guide/new-zealand) | [Nigeria](https://tvguideapi.com/guide/nigeria) |
| [Germany](https://tvguideapi.com/guide/germany) | [Mexico](https://tvguideapi.com/guide/mexico) | [India](https://tvguideapi.com/guide/india) | [Egypt](https://tvguideapi.com/guide/egypt) |
| [France](https://tvguideapi.com/guide/france) | [Brazil](https://tvguideapi.com/guide/brazil) | [Japan](https://tvguideapi.com/guide/japan) | [Saudi Arabia](https://tvguideapi.com/guide/saudi-arabia) |
| [Spain](https://tvguideapi.com/guide/spain) | [Argentina](https://tvguideapi.com/guide/argentina) | [South Korea](https://tvguideapi.com/guide/south-korea) | [United Arab Emirates](https://tvguideapi.com/guide/united-arab-emirates) |
| [Italy](https://tvguideapi.com/guide/italy) | [Chile](https://tvguideapi.com/guide/chile) | [Thailand](https://tvguideapi.com/guide/thailand) | [Qatar](https://tvguideapi.com/guide/qatar) |
| [Netherlands](https://tvguideapi.com/guide/netherlands) | [Colombia](https://tvguideapi.com/guide/colombia) | [Philippines](https://tvguideapi.com/guide/philippines) | [Morocco](https://tvguideapi.com/guide/morocco) |
| [Portugal](https://tvguideapi.com/guide/portugal) | [Peru](https://tvguideapi.com/guide/peru) | [Indonesia](https://tvguideapi.com/guide/indonesia) | [Kenya](https://tvguideapi.com/guide/kenya) |
| [Poland](https://tvguideapi.com/guide/poland) | [Panama](https://tvguideapi.com/guide/panama) | [Malaysia](https://tvguideapi.com/guide/malaysia) | [Israel](https://tvguideapi.com/guide/israel) |
| [Croatia](https://tvguideapi.com/guide/croatia) | [Jamaica](https://tvguideapi.com/guide/jamaica) | [Singapore](https://tvguideapi.com/guide/singapore) | |
| [Sweden](https://tvguideapi.com/guide/sweden) | | [Vietnam](https://tvguideapi.com/guide/vietnam) | |
| [Norway](https://tvguideapi.com/guide/norway) | | [Hong Kong](https://tvguideapi.com/guide/hong-kong) | |
| [Denmark](https://tvguideapi.com/guide/denmark) | | [Taiwan](https://tvguideapi.com/guide/taiwan) | |
| [Belgium](https://tvguideapi.com/guide/belgium) | | | |

Every other country is on the [coverage page](https://tvguideapi.com/coverage).

## For AI agents

- [MCP server](https://tvguideapi.com/mcp): the API as tools for Claude, ChatGPT and other agents
- [Agent skill](https://tvguideapi.com/skill.md) and [llms.txt](https://tvguideapi.com/llms.txt)
- [The documentation](https://tvguideapi.com/documentation), every endpoint with its parameters and answers

## Support

- Documentation: [tvguideapi.com/documentation](https://tvguideapi.com/documentation)
- API status: [tvguideapi.com/status](https://tvguideapi.com/status)
- Bugs in this client: [open an issue](https://github.com/TVGuideAPI-com/javascript-sdk/issues)
- Everything else: support@developerdata.net

The TV Guide API is run by [DeveloperData.net](https://developerdata.net). This client is MIT licensed; see [LICENSE](LICENSE). The data you read through it is under the [terms of the API](https://tvguideapi.com/terms).

Also available: the [PHP client](https://github.com/TVGuideAPI-com/php-sdk), the [Python client](https://github.com/TVGuideAPI-com/python-sdk) and the [Java client](https://github.com/TVGuideAPI-com/java-sdk).
