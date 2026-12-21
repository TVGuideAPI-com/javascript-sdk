// Your plan, what is left of it, and how each error comes back.
// Docs: https://tvguideapi.com/documentation/me and https://tvguideapi.com/documentation/usage
import { TVGuideAPI, AuthenticationError, UpgradeRequiredError, RateLimitError, ApiError } from '../src/index.js';

const tvg = new TVGuideAPI();
try {
  const u = await tvg.usage();
  console.log('Calls today:', u.data?.[0]?.calls_today, 'left this minute:', u.rateLimit.remaining);
  await tvg.countryNow('GB');
} catch (e) {
  if (e instanceof AuthenticationError) console.log('Key missing or not valid: https://tvguideapi.com/account');
  else if (e instanceof UpgradeRequiredError) console.log('Today and the days ahead need a paid plan: https://tvguideapi.com/pricing');
  else if (e instanceof RateLimitError) console.log(`Slow down, try again in ${e.retryAfter ?? 60} s`);
  else if (e instanceof ApiError) console.log(`${e.code}: ${e.message}`);
  else throw e;
}
