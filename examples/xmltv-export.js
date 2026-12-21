// A whole country as an XMLTV file for Kodi, Plex, Jellyfin, TiviMate or any IPTV player.
// Run: TVG_KEY=tvg_live_... node examples/xmltv-export.js GB guide.xml
// Docs: https://tvguideapi.com/documentation/xmltv
import { writeFile } from 'node:fs/promises';
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI(undefined, { timeout: 120000 });
const xml = await tvg.xmltv({ country: process.argv[2] ?? 'GB', days: 7 });
await writeFile(process.argv[3] ?? 'guide.xml', xml);
console.log(`Saved ${xml.length} characters`);
