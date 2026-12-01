/**
 * Vercel Serverless Function adapter for Mamal AI Tutor & Agent.
 * Delegates to netlify/functions/tutor.js so both Vercel and Netlify share one hardened handler.
 */
import { handler as netlifyHandler } from '../netlify/functions/tutor.js';

export default async function handler(req, res) {
  const rawBody =
    typeof req.body === 'string'
      ? req.body
      : (req.body && typeof req.body === 'object' ? JSON.stringify(req.body) : '');

  const event = {
    httpMethod: req.method || 'GET',
    headers: req.headers || {},
    body: rawBody,
  };

  const result = await netlifyHandler(event);
  if (result?.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      if (v !== undefined) res.setHeader(k, v);
    }
  }
  res.status(result?.statusCode || 200).send(result?.body ?? '');
}
