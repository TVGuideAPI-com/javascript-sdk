import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { TVGuideAPI, AuthenticationError, UpgradeRequiredError, verifyWebhook } from '../src/index.js';

function fake(...answers) {
  const sent = [];
  const f = async (url, init) => {
    sent.push({ url, init });
    const [status, headers, body] = answers.shift() ?? [500, {}, '{}'];
    return new Response(body, { status, headers });
  };
  return { f, sent };
}

test('countryNow sends the key and reads the data', async () => {
  const { f, sent } = fake([200, { 'x-ratelimit-remaining': '59' }, '{"data":[{"channel":"ch_1","now":{"title":"EastEnders"}}],"meta":{"count":1}}']);
  const r = await new TVGuideAPI('tvg_live_test', { fetch: f }).countryNow('gb');
  assert.equal(sent[0].url, 'https://api.tvguideapi.com/v1/countries/GB/now');
  assert.equal(sent[0].init.headers.Authorization, 'Bearer tvg_live_test');
  assert.equal(r.data[0].now.title, 'EastEnders');
  assert.equal(r.rateLimit.remaining, 59);
});

test('paginate follows meta.next', async () => {
  const { f, sent } = fake([200, {}, '{"data":[1,2],"meta":{"next":"c_2"}}'], [200, {}, '{"data":[3],"meta":{"next":null}}']);
  const got = [];
  for await (const x of new TVGuideAPI('k', { fetch: f }).paginate('/v1/channels')) got.push(x);
  assert.deepEqual(got, [1, 2, 3]);
  assert.match(sent[1].url, /cursor=c_2/);
});

test('errors are typed', async () => {
  let { f } = fake([401, {}, '{"error":{"code":"unauthorized","message":"That key is not valid."}}']);
  await assert.rejects(new TVGuideAPI('bad', { fetch: f }).me(), AuthenticationError);
  ({ f } = fake([403, {}, '{"error":{"code":"upgrade_required","message":"Today needs the Live plan."}}']));
  await assert.rejects(new TVGuideAPI('k', { fetch: f }).countryNow('US'), (e) => e instanceof UpgradeRequiredError && e.code === 'upgrade_required');
});

test('retries on 429', async () => {
  const { f, sent } = fake([429, { 'retry-after': '1' }, '{}'], [200, {}, '{"data":{"plan":"live"},"meta":{}}']);
  const r = await new TVGuideAPI('k', { fetch: f, retries: 1 }).me();
  assert.equal(r.data.plan, 'live');
  assert.equal(sent.length, 2);
});

test('webhook signature', async () => {
  const body = '{"event":"listing.changed"}', secret = 'whsec_test', t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
  assert.equal(await verifyWebhook(body, `t=${t},v1=${v1}`, secret), true);
  assert.equal(await verifyWebhook(body + ' ', `t=${t},v1=${v1}`, secret), false);
  assert.equal(await verifyWebhook(body, `t=${t - 3600},v1=${v1}`, secret), false);
});
