// Receive webhook calls with Node's own http server and check each one is ours before acting on it.
// Run: TVG_WEBHOOK_SECRET=... node examples/webhook-receiver.js
// Docs: https://tvguideapi.com/documentation/webhooks and https://tvguideapi.com/documentation/webhook-events
import { createServer } from 'node:http';
import { verifyWebhook } from '../src/index.js';

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks);
  if (!(await verifyWebhook(raw, req.headers['x-tvg-signature'] ?? '', process.env.TVG_WEBHOOK_SECRET ?? ''))) {
    res.writeHead(401).end();
    return;
  }
  console.log(req.headers['x-tvg-event'], JSON.parse(raw.toString()).data);
  res.writeHead(204).end();
}).listen(8080);
