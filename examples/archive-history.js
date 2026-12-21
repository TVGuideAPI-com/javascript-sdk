// A channel's past schedules from the archive (Archive plan), every page followed.
// Run: TVG_KEY=tvg_archive_... node examples/archive-history.js ch_32gwq228 2015-12-24 2015-12-26
// Docs: https://tvguideapi.com/documentation/channels-id-history
import { TVGuideAPI } from '../src/index.js';

const tvg = new TVGuideAPI();
const [id = 'ch_32gwq228', from = '2015-12-24', to = '2015-12-26'] = process.argv.slice(2);
for await (const slot of tvg.paginate(`/v1/channels/${id}/history`, { from, to })) console.log(slot.start, slot.title);
