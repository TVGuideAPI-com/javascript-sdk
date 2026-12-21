// Keep your own copy of the guide in step: every listing that moved, appeared or went since your last run.
// Run every few minutes from cron: TVG_KEY=tvg_live_... node examples/keep-in-sync.js
// Docs: https://tvguideapi.com/documentation/changes
import { readFile, writeFile } from 'node:fs/promises';
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI();
const state = new URL('./.last-sync', import.meta.url);
const since = (await readFile(state, 'utf8').catch(() => '')).trim() || new Date(Date.now() - 3600e3).toISOString().slice(0, 19) + 'Z';
const started = new Date().toISOString().slice(0, 19) + 'Z';
for await (const change of tvg.paginate('/v1/changes', { since, country: 'GB' })) {
  console.log(change.change, change.title ?? ''); // apply it to your own store
}
await writeFile(state, started);
