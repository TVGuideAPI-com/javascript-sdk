/** The official JavaScript client for the TV Guide API: https://tvguideapi.com/documentation */

export declare const VERSION: string;
export declare const BASE_URL: string;

export type Params = Record<string, string | number | boolean | Array<string | number> | null | undefined>;

export interface Options {
  /** Defaults to https://api.tvguideapi.com */
  baseUrl?: string;
  /** Milliseconds, default 30000. */
  timeout?: number;
  /** Tries again on 429 and 5xx, after Retry-After. Default 2. */
  retries?: number;
  /** Your own fetch (for tests, proxies, or an older runtime). */
  fetch?: typeof fetch;
}

export declare class Response<T = any> implements Iterable<T> {
  readonly data: T | T[] | null;
  readonly meta: { count?: number; next?: string | null; took_ms?: number; [k: string]: unknown };
  readonly status: number;
  readonly headers: Record<string, string>;
  readonly rateLimit: { limit: number | null; remaining: number | null; reset: number | null; quotaRemaining: number | null };
  /** The cursor for the next page, or null on the last. */
  readonly next: string | null;
  readonly cached: boolean;
  [Symbol.iterator](): Iterator<T>;
}

export declare class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly headers: Record<string, string>;
  readonly retryAfter: number | null;
}
export declare class AuthenticationError extends ApiError {}
export declare class UpgradeRequiredError extends ApiError {}
export declare class NotFoundError extends ApiError {}
export declare class RateLimitError extends ApiError {}
export declare class ValidationError extends ApiError {}

/** Check a webhook call is ours (X-TVG-Signature). https://tvguideapi.com/documentation/webhook-events */
export declare function verifyWebhook(rawBody: string | ArrayBuffer | Uint8Array, signatureHeader: string, secret: string, toleranceS?: number): Promise<boolean>;

export declare class TVGuideAPI {
  /** apiKey defaults to process.env.TVG_KEY. Get a free one at https://tvguideapi.com/account */
  constructor(apiKey?: string, options?: Options);
  /** Every channel, filtered by country, category or logo. https://tvguideapi.com/documentation/channels */
  channels(params?: Params): Promise<Response>;
  /** Find a channel by name. https://tvguideapi.com/documentation/channels-search */
  searchChannels(q: string, params?: Params): Promise<Response>;
  /** One channel. https://tvguideapi.com/documentation/channels-id */
  channel(id: string, params?: Params): Promise<Response>;
  /** A channel's day, slot by slot (params: date, tz, fields). https://tvguideapi.com/documentation/channels-id-schedule */
  schedule(id: string, params?: Params): Promise<Response>;
  /** Now and next on a channel. https://tvguideapi.com/documentation/channels-id-now */
  channelNow(id: string, params?: Params): Promise<Response>;
  /** The next programmes on a channel (params: count). https://tvguideapi.com/documentation/channels-id-next */
  channelNext(id: string, params?: Params): Promise<Response>;
  /** Where to watch a channel free. https://tvguideapi.com/documentation/channels-id-free-view */
  freeView(id: string, params?: Params): Promise<Response>;
  /** A channel's past schedules, up to 31 days a call (Archive plan). https://tvguideapi.com/documentation/channels-id-history */
  history(id: string, from: string, to: string, params?: Params): Promise<Response>;
  /** Every country with its channel counts. https://tvguideapi.com/documentation/countries */
  countries(params?: Params): Promise<Response>;
  /** One country and how full its data is. https://tvguideapi.com/documentation/countries-country */
  country(cc: string, params?: Params): Promise<Response>;
  /** Every channel in a country. https://tvguideapi.com/documentation/countries-country-channels */
  countryChannels(cc: string, params?: Params): Promise<Response>;
  /** What is on now on every channel in a country. https://tvguideapi.com/documentation/countries-country-now */
  countryNow(cc: string, params?: Params): Promise<Response>;
  /** Prime time tonight on every channel in a country (params: from_hour). https://tvguideapi.com/documentation/countries-country-tonight */
  countryTonight(cc: string, params?: Params): Promise<Response>;
  /** How full a country's data is on a day (params: date). https://tvguideapi.com/documentation/countries-country-coverage */
  countryCoverage(cc: string, params?: Params): Promise<Response>;
  /** A guide grid for up to 50 channels, or a country (params: channels or country, from, to). https://tvguideapi.com/documentation/guide */
  guide(params?: Params): Promise<Response>;
  /** What is on now across channels or countries. https://tvguideapi.com/documentation/now */
  now(params?: Params): Promise<Response>;
  /** What comes next across channels or countries. https://tvguideapi.com/documentation/next */
  nextUp(params?: Params): Promise<Response>;
  /** One programme slot. https://tvguideapi.com/documentation/listings-id */
  listing(id: string, params?: Params): Promise<Response>;
  /** Search the listings by words. https://tvguideapi.com/documentation/listings-search */
  searchListings(q: string, params?: Params): Promise<Response>;
  /** New series and season premieres. https://tvguideapi.com/documentation/premieres */
  premieres(params?: Params): Promise<Response>;
  /** Programmes airing live. https://tvguideapi.com/documentation/live */
  live(params?: Params): Promise<Response>;
  /** Every listing that moved, appeared or went since a time. https://tvguideapi.com/documentation/changes */
  changes(since: string, params?: Params): Promise<Response>;
  /** The nightly bulk files (Complete plan). https://tvguideapi.com/documentation/exports */
  exports(params?: Params): Promise<Response>;
  /** Find a show by name. https://tvguideapi.com/documentation/shows-search */
  searchShows(q: string, params?: Params): Promise<Response>;
  /** One show. https://tvguideapi.com/documentation/shows-id */
  show(id: string, params?: Params): Promise<Response>;
  /** A show's episodes. https://tvguideapi.com/documentation/shows-id-episodes */
  showEpisodes(id: string, params?: Params): Promise<Response>;
  /** A show's cast. https://tvguideapi.com/documentation/shows-id-cast */
  showCast(id: string, params?: Params): Promise<Response>;
  /** Where and when a show airs next. https://tvguideapi.com/documentation/shows-id-airings */
  showAirings(id: string, params?: Params): Promise<Response>;
  /** Every past airing of a show (Archive plan). https://tvguideapi.com/documentation/shows-id-history */
  showHistory(id: string, params?: Params): Promise<Response>;
  /** One episode. https://tvguideapi.com/documentation/episodes-id */
  episode(id: string, params?: Params): Promise<Response>;
  /** Where and when an episode airs. https://tvguideapi.com/documentation/episodes-id-airings */
  episodeAirings(id: string, params?: Params): Promise<Response>;
  /** Streaming services. https://tvguideapi.com/documentation/streaming */
  streaming(params?: Params): Promise<Response>;
  /** TV networks. https://tvguideapi.com/documentation/networks */
  networks(params?: Params): Promise<Response>;
  /** A network's shows. https://tvguideapi.com/documentation/networks-id-shows */
  networkShows(id: string, params?: Params): Promise<Response>;
  /** The sports held. https://tvguideapi.com/documentation/sports */
  sports(params?: Params): Promise<Response>;
  /** Leagues and competitions. https://tvguideapi.com/documentation/leagues */
  leagues(params?: Params): Promise<Response>;
  /** A league's events. https://tvguideapi.com/documentation/leagues-id-events */
  leagueEvents(id: string, params?: Params): Promise<Response>;
  /** Sport on TV by sport, league, country and day. https://tvguideapi.com/documentation/events */
  events(params?: Params): Promise<Response>;
  /** One event. https://tvguideapi.com/documentation/events-id */
  event(id: string, params?: Params): Promise<Response>;
  /** Every channel showing an event, by country. https://tvguideapi.com/documentation/events-id-broadcasts */
  eventBroadcasts(id: string, params?: Params): Promise<Response>;
  /** Events on now. https://tvguideapi.com/documentation/events-live */
  liveEvents(params?: Params): Promise<Response>;
  /** Events coming up. https://tvguideapi.com/documentation/events-upcoming */
  upcomingEvents(params?: Params): Promise<Response>;
  /** Later showings of an event. https://tvguideapi.com/documentation/events-id-replays */
  eventReplays(id: string, params?: Params): Promise<Response>;
  /** A team's events. https://tvguideapi.com/documentation/teams-id-events */
  teamEvents(id: string, params?: Params): Promise<Response>;
  /** Who holds a competition's rights, by country and season. https://tvguideapi.com/documentation/rights */
  rights(competition: string, params?: Params): Promise<Response>;
  /** For bars and venues: what to show tonight, live first. https://tvguideapi.com/documentation/venue-tonight */
  venueTonight(country: string, params?: Params): Promise<Response>;
  /** For bars and venues: the week ahead. https://tvguideapi.com/documentation/venue-week */
  venueWeek(country: string, params?: Params): Promise<Response>;
  /** Your key and plan. https://tvguideapi.com/documentation/me */
  me(params?: Params): Promise<Response>;
  /** Your calls and limits. https://tvguideapi.com/documentation/usage */
  usage(params?: Params): Promise<Response>;
  /** The API's status and the freshness of every source. https://tvguideapi.com/documentation/status */
  status(params?: Params): Promise<Response>;
  /** Field fill by country. https://tvguideapi.com/documentation/fields */
  fields(params?: Params): Promise<Response>;
  /** The sources with their licences. https://tvguideapi.com/documentation/sources */
  sources(params?: Params): Promise<Response>;
  /** Your webhooks. https://tvguideapi.com/documentation/webhooks */
  webhooks(params?: Params): Promise<Response>;
  /** One webhook. https://tvguideapi.com/documentation/webhooks-id */
  webhook(id: string, params?: Params): Promise<Response>;
  /** Remove a webhook. https://tvguideapi.com/documentation/delete-webhooks-id */
  deleteWebhook(id: string, params?: Params): Promise<Response>;
  /** Send a test call to a webhook. https://tvguideapi.com/documentation/post-webhooks-id-test */
  testWebhook(id: string, params?: Params): Promise<Response>;

  /** A country or a set of channels as an XMLTV file. https://tvguideapi.com/documentation/xmltv */
  xmltv(params?: Params): Promise<string>;
  /** One nightly bulk file as bytes. https://tvguideapi.com/documentation/exports-day-file */
  exportFile(day: string, file: string): Promise<Uint8Array>;
  /** Register a webhook. https://tvguideapi.com/documentation/post-webhooks */
  createWebhook(url: string, events: string[], filter: Record<string, unknown>): Promise<Response>;
  /** Any GET path. */
  get(path: string, params?: Params): Promise<Response>;
  /** Every item across every page. https://tvguideapi.com/documentation/paging */
  paginate<T = any>(path: string, params?: Params, maxPages?: number): AsyncGenerator<T>;
  request(method: string, path: string, params?: Params, body?: unknown): Promise<Response>;
  raw(path: string, params?: Params): Promise<Uint8Array>;
}

export default TVGuideAPI;
