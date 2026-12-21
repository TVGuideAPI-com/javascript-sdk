/**
 * The official JavaScript client for the TV Guide API: https://tvguideapi.com/documentation
 *
 *   import { TVGuideAPI } from 'tvguideapi';
 *   const tvg = new TVGuideAPI(process.env.TVG_KEY);
 *   for (const row of (await tvg.countryNow('GB')).data) console.log(row.name, row.now?.title);
 *
 * Runs on Node 18+, Deno, Bun, Cloudflare Workers and in browsers (keep your key on a server). No dependencies.
 * Every time in an answer is UTC.
 */

export const VERSION = '1.0.0';
export const BASE_URL = 'https://api.tvguideapi.com';

/** Any error the API answers with. `code` is the API's own code; `status` the HTTP status. */
export class ApiError extends Error {
  constructor(message, status, code, headers = {}) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.headers = headers;
  }

  /** Seconds the API asks you to wait before the next call (Retry-After), or null. */
  get retryAfter() {
    const v = this.headers['retry-after'];
    return v && /^\d+$/.test(v) ? Number(v) : null;
  }
}
/** The key is missing or not valid (401 unauthorized). Your keys: https://tvguideapi.com/account */
export class AuthenticationError extends ApiError {}
/** The call needs a higher plan (403 upgrade_required). Plans: https://tvguideapi.com/pricing */
export class UpgradeRequiredError extends ApiError {}
/** No channel, show, episode or event has that id (404 not_found). */
export class NotFoundError extends ApiError {}
/** Too many calls a minute or at once, or the quota is used (429). See `retryAfter`. */
export class RateLimitError extends ApiError {}
/** A parameter is wrong or unknown (400 bad_request, unknown_parameter). */
export class ValidationError extends ApiError {}

/** One answer: data (a list or one object), meta (count, next cursor, took_ms) and what your plan has left. */
export class Response {
  constructor(data, meta, status, headers) {
    this.data = data;
    this.meta = meta || {};
    this.status = status;
    this.headers = headers || {};
    const n = (h) => (headers && /^-?\d+$/.test(headers[h] ?? '') ? Number(headers[h]) : null);
    this.rateLimit = { limit: n('x-ratelimit-limit'), remaining: n('x-ratelimit-remaining'), reset: n('x-ratelimit-reset'), quotaRemaining: n('x-quota-remaining') };
  }

  /** The cursor for the next page, or null on the last. */
  get next() { return typeof this.meta.next === 'string' && this.meta.next ? this.meta.next : null; }

  /** Answered from the API's cache. */
  get cached() { return String(this.headers['x-cache'] || '').toUpperCase() === 'HIT'; }

  *[Symbol.iterator]() {
    if (Array.isArray(this.data)) yield* this.data;
    else if (this.data != null) yield this.data;
  }
}

/**
 * Check a webhook call is ours. Each call carries X-TVG-Signature: t=<unix time>,v1=<hex>, the HMAC-SHA256 of
 * "<t>.<raw body>" with your webhook's secret. Calls older than toleranceS are refused.
 * https://tvguideapi.com/documentation/webhook-events
 * @returns {Promise<boolean>}
 */
export async function verifyWebhook(rawBody, signatureHeader, secret, toleranceS = 300) {
  const parts = Object.fromEntries(String(signatureHeader || '').split(',').map((p) => p.trim().split('=', 2)).filter((p) => p.length === 2));
  const t = Number(parts.t), v1 = parts.v1 || '';
  if (!Number.isInteger(t) || t <= 0 || !v1 || Math.abs(Date.now() / 1000 - t) > toleranceS) return false;
  const subtle = globalThis.crypto?.subtle ?? (await import('node:crypto')).webcrypto.subtle;
  const te = new TextEncoder();
  const body = typeof rawBody === 'string' ? te.encode(rawBody) : new Uint8Array(rawBody);
  const msg = new Uint8Array(te.encode(`${t}.`).length + body.length);
  msg.set(te.encode(`${t}.`)); msg.set(body, te.encode(`${t}.`).length);
  const key = await subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = [...new Uint8Array(await subtle.sign('HMAC', key, msg))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (sig.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}

const enc = (s) => encodeURIComponent(String(s));
const ccOf = (c) => {
  const v = String(c ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(v)) throw new TypeError('A country is its two-letter ISO code, such as GB or US');
  return v;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class TVGuideAPI {
  /**
   * @param {string} [apiKey] your key; defaults to process.env.TVG_KEY. Get a free one at https://tvguideapi.com/account
   * @param {{ baseUrl?: string, timeout?: number, retries?: number, fetch?: typeof fetch }} [options]
   */
  constructor(apiKey, options = {}) {
    const key = (apiKey ?? globalThis.process?.env?.TVG_KEY ?? '').trim();
    if (!key) throw new TypeError('An API key is needed: get a free one at https://tvguideapi.com/account');
    this.#key = key;
    this.#base = (options.baseUrl ?? BASE_URL).replace(/\/+$/, '');
    this.#timeout = options.timeout ?? 30000;
    this.#retries = Math.max(0, options.retries ?? 2);
    this.#fetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  #key; #base; #timeout; #retries; #fetch;

  // ------------------------------------------------------------ channels
  /** Every channel, filtered by country, category or logo. https://tvguideapi.com/documentation/channels */
  channels(params = {}) {
    return this.get(`/v1/channels`, params);
  }

  /** Find a channel by name. https://tvguideapi.com/documentation/channels-search */
  searchChannels(q, params = {}) {
    return this.get(`/v1/channels/search`, { q, ...params });
  }

  /** One channel. https://tvguideapi.com/documentation/channels-id */
  channel(id, params = {}) {
    return this.get(`/v1/channels/${enc(id)}`, params);
  }

  /** A channel's day, slot by slot (params: date, tz, fields). https://tvguideapi.com/documentation/channels-id-schedule */
  schedule(id, params = {}) {
    return this.get(`/v1/channels/${enc(id)}/schedule`, params);
  }

  /** Now and next on a channel. https://tvguideapi.com/documentation/channels-id-now */
  channelNow(id, params = {}) {
    return this.get(`/v1/channels/${enc(id)}/now`, params);
  }

  /** The next programmes on a channel (params: count). https://tvguideapi.com/documentation/channels-id-next */
  channelNext(id, params = {}) {
    return this.get(`/v1/channels/${enc(id)}/next`, params);
  }

  /** Where to watch a channel free. https://tvguideapi.com/documentation/channels-id-free-view */
  freeView(id, params = {}) {
    return this.get(`/v1/channels/${enc(id)}/free-view`, params);
  }

  /** A channel's past schedules, up to 31 days a call (Archive plan). https://tvguideapi.com/documentation/channels-id-history */
  history(id, from, to, params = {}) {
    return this.get(`/v1/channels/${enc(id)}/history`, { from, to, ...params });
  }


  // ------------------------------------------------------------ countries
  /** Every country with its channel counts. https://tvguideapi.com/documentation/countries */
  countries(params = {}) {
    return this.get(`/v1/countries`, params);
  }

  /** One country and how full its data is. https://tvguideapi.com/documentation/countries-country */
  country(cc, params = {}) {
    return this.get(`/v1/countries/${ccOf(cc)}`, params);
  }

  /** Every channel in a country. https://tvguideapi.com/documentation/countries-country-channels */
  countryChannels(cc, params = {}) {
    return this.get(`/v1/countries/${ccOf(cc)}/channels`, params);
  }

  /** What is on now on every channel in a country. https://tvguideapi.com/documentation/countries-country-now */
  countryNow(cc, params = {}) {
    return this.get(`/v1/countries/${ccOf(cc)}/now`, params);
  }

  /** Prime time tonight on every channel in a country (params: from_hour). https://tvguideapi.com/documentation/countries-country-tonight */
  countryTonight(cc, params = {}) {
    return this.get(`/v1/countries/${ccOf(cc)}/tonight`, params);
  }

  /** How full a country's data is on a day (params: date). https://tvguideapi.com/documentation/countries-country-coverage */
  countryCoverage(cc, params = {}) {
    return this.get(`/v1/countries/${ccOf(cc)}/coverage`, params);
  }


  // ------------------------------------------------------------ guide
  /** A guide grid for up to 50 channels, or a country (params: channels or country, from, to). https://tvguideapi.com/documentation/guide */
  guide(params = {}) {
    return this.get(`/v1/guide`, params);
  }

  /** What is on now across channels or countries. https://tvguideapi.com/documentation/now */
  now(params = {}) {
    return this.get(`/v1/now`, params);
  }

  /** What comes next across channels or countries. https://tvguideapi.com/documentation/next */
  nextUp(params = {}) {
    return this.get(`/v1/next`, params);
  }

  /** One programme slot. https://tvguideapi.com/documentation/listings-id */
  listing(id, params = {}) {
    return this.get(`/v1/listings/${enc(id)}`, params);
  }

  /** Search the listings by words. https://tvguideapi.com/documentation/listings-search */
  searchListings(q, params = {}) {
    return this.get(`/v1/listings/search`, { q, ...params });
  }

  /** New series and season premieres. https://tvguideapi.com/documentation/premieres */
  premieres(params = {}) {
    return this.get(`/v1/premieres`, params);
  }

  /** Programmes airing live. https://tvguideapi.com/documentation/live */
  live(params = {}) {
    return this.get(`/v1/live`, params);
  }

  /** Every listing that moved, appeared or went since a time. https://tvguideapi.com/documentation/changes */
  changes(since, params = {}) {
    return this.get(`/v1/changes`, { since, ...params });
  }

  /** The nightly bulk files (Complete plan). https://tvguideapi.com/documentation/exports */
  exports(params = {}) {
    return this.get(`/v1/exports`, params);
  }


  // ------------------------------------------------------------ shows
  /** Find a show by name. https://tvguideapi.com/documentation/shows-search */
  searchShows(q, params = {}) {
    return this.get(`/v1/shows/search`, { q, ...params });
  }

  /** One show. https://tvguideapi.com/documentation/shows-id */
  show(id, params = {}) {
    return this.get(`/v1/shows/${enc(id)}`, params);
  }

  /** A show's episodes. https://tvguideapi.com/documentation/shows-id-episodes */
  showEpisodes(id, params = {}) {
    return this.get(`/v1/shows/${enc(id)}/episodes`, params);
  }

  /** A show's cast. https://tvguideapi.com/documentation/shows-id-cast */
  showCast(id, params = {}) {
    return this.get(`/v1/shows/${enc(id)}/cast`, params);
  }

  /** Where and when a show airs next. https://tvguideapi.com/documentation/shows-id-airings */
  showAirings(id, params = {}) {
    return this.get(`/v1/shows/${enc(id)}/airings`, params);
  }

  /** Every past airing of a show (Archive plan). https://tvguideapi.com/documentation/shows-id-history */
  showHistory(id, params = {}) {
    return this.get(`/v1/shows/${enc(id)}/history`, params);
  }

  /** One episode. https://tvguideapi.com/documentation/episodes-id */
  episode(id, params = {}) {
    return this.get(`/v1/episodes/${enc(id)}`, params);
  }

  /** Where and when an episode airs. https://tvguideapi.com/documentation/episodes-id-airings */
  episodeAirings(id, params = {}) {
    return this.get(`/v1/episodes/${enc(id)}/airings`, params);
  }

  /** Streaming services. https://tvguideapi.com/documentation/streaming */
  streaming(params = {}) {
    return this.get(`/v1/streaming`, params);
  }

  /** TV networks. https://tvguideapi.com/documentation/networks */
  networks(params = {}) {
    return this.get(`/v1/networks`, params);
  }

  /** A network's shows. https://tvguideapi.com/documentation/networks-id-shows */
  networkShows(id, params = {}) {
    return this.get(`/v1/networks/${enc(id)}/shows`, params);
  }


  // ------------------------------------------------------------ sport
  /** The sports held. https://tvguideapi.com/documentation/sports */
  sports(params = {}) {
    return this.get(`/v1/sports`, params);
  }

  /** Leagues and competitions. https://tvguideapi.com/documentation/leagues */
  leagues(params = {}) {
    return this.get(`/v1/leagues`, params);
  }

  /** A league's events. https://tvguideapi.com/documentation/leagues-id-events */
  leagueEvents(id, params = {}) {
    return this.get(`/v1/leagues/${enc(id)}/events`, params);
  }

  /** Sport on TV by sport, league, country and day. https://tvguideapi.com/documentation/events */
  events(params = {}) {
    return this.get(`/v1/events`, params);
  }

  /** One event. https://tvguideapi.com/documentation/events-id */
  event(id, params = {}) {
    return this.get(`/v1/events/${enc(id)}`, params);
  }

  /** Every channel showing an event, by country. https://tvguideapi.com/documentation/events-id-broadcasts */
  eventBroadcasts(id, params = {}) {
    return this.get(`/v1/events/${enc(id)}/broadcasts`, params);
  }

  /** Events on now. https://tvguideapi.com/documentation/events-live */
  liveEvents(params = {}) {
    return this.get(`/v1/events/live`, params);
  }

  /** Events coming up. https://tvguideapi.com/documentation/events-upcoming */
  upcomingEvents(params = {}) {
    return this.get(`/v1/events/upcoming`, params);
  }

  /** Later showings of an event. https://tvguideapi.com/documentation/events-id-replays */
  eventReplays(id, params = {}) {
    return this.get(`/v1/events/${enc(id)}/replays`, params);
  }

  /** A team's events. https://tvguideapi.com/documentation/teams-id-events */
  teamEvents(id, params = {}) {
    return this.get(`/v1/teams/${enc(id)}/events`, params);
  }

  /** Who holds a competition's rights, by country and season. https://tvguideapi.com/documentation/rights */
  rights(competition, params = {}) {
    return this.get(`/v1/rights`, { competition, ...params });
  }

  /** For bars and venues: what to show tonight, live first. https://tvguideapi.com/documentation/venue-tonight */
  venueTonight(country, params = {}) {
    return this.get(`/v1/venue/tonight`, { country, ...params });
  }

  /** For bars and venues: the week ahead. https://tvguideapi.com/documentation/venue-week */
  venueWeek(country, params = {}) {
    return this.get(`/v1/venue/week`, { country, ...params });
  }


  // ------------------------------------------------------------ account
  /** Your key and plan. https://tvguideapi.com/documentation/me */
  me(params = {}) {
    return this.get(`/v1/me`, params);
  }

  /** Your calls and limits. https://tvguideapi.com/documentation/usage */
  usage(params = {}) {
    return this.get(`/v1/usage`, params);
  }

  /** The API's status and the freshness of every source. https://tvguideapi.com/documentation/status */
  status(params = {}) {
    return this.get(`/v1/status`, params);
  }

  /** Field fill by country. https://tvguideapi.com/documentation/fields */
  fields(params = {}) {
    return this.get(`/v1/fields`, params);
  }

  /** The sources with their licences. https://tvguideapi.com/documentation/sources */
  sources(params = {}) {
    return this.get(`/v1/sources`, params);
  }


  // ------------------------------------------------------------ webhooks
  /** Your webhooks. https://tvguideapi.com/documentation/webhooks */
  webhooks(params = {}) {
    return this.get(`/v1/webhooks`, params);
  }

  /** One webhook. https://tvguideapi.com/documentation/webhooks-id */
  webhook(id, params = {}) {
    return this.get(`/v1/webhooks/${enc(id)}`, params);
  }

  /** Remove a webhook. https://tvguideapi.com/documentation/delete-webhooks-id */
  deleteWebhook(id, params = {}) {
    return this.request('DELETE', `/v1/webhooks/${enc(id)}`, params);
  }

  /** Send a test call to a webhook. https://tvguideapi.com/documentation/post-webhooks-id-test */
  testWebhook(id, params = {}) {
    return this.request('POST', `/v1/webhooks/${enc(id)}/test`, params);
  }


  // ------------------------------------------------------------ files and hooks

  /** A country or a set of channels as an XMLTV file, as text. https://tvguideapi.com/documentation/xmltv */
  async xmltv(params = {}) {
    return new TextDecoder().decode(await this.raw('/v1/xmltv', params));
  }

  /** One nightly bulk file as bytes (Complete plan). https://tvguideapi.com/documentation/exports-day-file */
  exportFile(day, file) {
    return this.raw(`/v1/exports/${enc(day)}/${enc(file)}`);
  }

  /** Register a webhook. https://tvguideapi.com/documentation/post-webhooks */
  createWebhook(url, events, filter) {
    return this.request('POST', '/v1/webhooks', {}, { url, events, filter });
  }

  // ------------------------------------------------------------------ plumbing

  /** Any GET path, for an endpoint this version has no method for yet. */
  get(path, params = {}) {
    return this.request('GET', path, params);
  }

  /**
   * Every item across every page, following meta.next. https://tvguideapi.com/documentation/paging
   *   for await (const channel of tvg.paginate('/v1/countries/US/channels', { limit: 500 })) { ... }
   */
  async *paginate(path, params = {}, maxPages = 1000) {
    let cursor = null;
    for (let page = 0; page < maxPages; page++) {
      const r = await this.get(path, cursor ? { ...params, cursor } : params);
      yield* r;
      cursor = r.next;
      if (!cursor) return;
    }
  }

  async request(method, path, params = {}, body = undefined) {
    const { status, headers, bytes } = await this.#call(method, path, params, body);
    let j = {};
    try { j = bytes.length ? JSON.parse(new TextDecoder().decode(bytes)) : {}; }
    catch { throw new ApiError(`The answer was not JSON (HTTP ${status})`, status, 'bad_answer', headers); }
    return new Response(j.data ?? null, j.meta ?? {}, status, headers);
  }

  /** The body as bytes (XMLTV, bulk files). */
  async raw(path, params = {}) {
    return (await this.#call('GET', path, params)).bytes;
  }

  async #call(method, path, params, body) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null) q.set(k, Array.isArray(v) ? v.join(',') : String(v));
    const url = this.#base + path + (q.size || [...q].length ? `?${q}` : '');
    const headers = { Authorization: `Bearer ${this.#key}`, Accept: 'application/json' };
    if (globalThis.process?.versions?.node) headers['User-Agent'] = `tvguideapi-js/${VERSION} (Node ${globalThis.process.versions.node})`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    for (let attempt = 0; ; attempt++) {
      let res;
      try {
        res = await this.#fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(this.#timeout) });
      } catch (e) {
        throw new ApiError(`Could not reach the API: ${e.message}`, 0, 'network', {});
      }
      const h = {};
      res.headers.forEach((v, k) => { h[k.toLowerCase()] = v; });
      // a 429 or a 5xx is tried again, after the wait the API asks for (Retry-After)
      if ((res.status === 429 || res.status >= 500) && attempt < this.#retries) {
        const ra = Number(h['retry-after']);
        await sleep(1000 * Math.max(1, Math.min(30, Number.isFinite(ra) && ra > 0 ? ra : 2 ** attempt)));
        continue;
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (res.status >= 400) throw errorOf(res.status, h, bytes);
      return { status: res.status, headers: h, bytes };
    }
  }
}

function errorOf(status, headers, bytes) {
  let code = '', msg = '';
  try {
    const j = JSON.parse(new TextDecoder().decode(bytes));
    const e = j && typeof j === 'object' ? j.error ?? j : {};
    if (e && typeof e === 'object') { code = String(e.code ?? ''); msg = String(e.message ?? ''); }
  } catch { /* not JSON */ }
  msg ||= `HTTP ${status}`;
  if (status === 401 || code === 'unauthorized') return new AuthenticationError(msg, status, code || 'unauthorized', headers);
  if (code === 'upgrade_required' || status === 402) return new UpgradeRequiredError(msg, status, code || 'upgrade_required', headers);
  if (status === 404 || code === 'not_found') return new NotFoundError(msg, status, code || 'not_found', headers);
  if (status === 429 || ['rate_limited', 'quota_exceeded', 'too_many_at_once'].includes(code)) return new RateLimitError(msg, status, code || 'rate_limited', headers);
  if (status === 400 || status === 422 || ['bad_request', 'unknown_parameter'].includes(code)) return new ValidationError(msg, status, code || 'bad_request', headers);
  return new ApiError(msg, status, code || 'server_error', headers);
}

export default TVGuideAPI;
