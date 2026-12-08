'use strict';

/**
 * Part A — Stored XSS in a comment section: demonstration + remediation.
 *
 * The same comment data is served to two different pages:
 *
 *   GET  /vulnerable        renders comments with innerHTML, no CSP  -> attack fires
 *   GET  /fixed             renders comments with textContent, helmet + CSP -> attack dies
 *
 * API:
 *   GET    /api/comments        raw stored comments
 *   POST   /api/comments        store a comment verbatim      (the vulnerable write path)
 *   POST   /api/comments/safe   store a comment after sanitizing (the fixed write path)
 *   DELETE /api/comments        clear the store
 */

const crypto = require('node:crypto');
const path = require('node:path');

const express = require('express');
const helmet = require('helmet');
const sanitizeHtml = require('sanitize-html');

const PORT = Number(process.env.PORT) || 5000;
const MAX_BODY_LENGTH = 1000;
const MAX_AUTHOR_LENGTH = 40;

const PAGES_DIR = path.join(__dirname, 'pages');
const PUBLIC_DIR = path.join(__dirname, 'public');

/**
 * In-memory stand-in for MongoDB so the demo runs with no external service.
 * To use Mongoose instead, replace these three functions with
 * `Comment.find()`, `Comment.create()` and `Comment.deleteMany()` — nothing
 * else in this file needs to change.
 */
const comments = [];

function createComment(author, body) {
  const comment = {
    _id: crypto.randomUUID(),
    author,
    body,
    createdAt: new Date().toISOString(),
  };
  comments.push(comment);
  return comment;
}

function listComments() {
  return comments;
}

function clearComments() {
  comments.length = 0;
}

/**
 * Sanitization layer. Every tag and attribute that is not explicitly listed is
 * removed, so `<img src=x onerror=...>` never reaches storage with its handler
 * intact.
 */
function sanitizeComment(text) {
  return sanitizeHtml(text, {
    allowedTags: ['b', 'i', 'em', 'strong', 'code'],
    allowedAttributes: {}, // no attributes at all, so onerror/onclick cannot survive
    disallowedTagsMode: 'discard',
  });
}

/** Reject anything that is not a short, non-empty string. */
function readString(value, maxLength) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, maxLength);
}

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

// nosniff is safe on every response, including JSON, so it is applied globally.
// The CSP is not — it only protects documents, so it is scoped to the pages below.
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

app.use(express.static(PUBLIC_DIR, { index: false }));

/**
 * Security headers for the fixed pages. Helmet's defaults are merged in, and
 * every override below is deliberate.
 */
const fixedHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      // Only same-origin script files. No 'unsafe-inline', so an injected
      // <script> tag cannot run, and script-src-attr 'none' blocks inline
      // event handlers such as onerror= and onclick=.
      scriptSrc: ["'self'"],
      scriptSrcAttr: ["'none'"],
      // Overrides helmet's default, which allows 'unsafe-inline'. All styling
      // lives in an external stylesheet, so inline styles are not needed.
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      // The page may only call back to its own origin, so a payload cannot
      // exfiltrate stolen data to an attacker-controlled host.
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      // helmet sends this by default. Drop it for the demo so a browser does
      // not upgrade http://localhost:5000 to https://localhost:5000.
      upgradeInsecureRequests: null,
    },
  },
  // HSTS is meaningless over plain HTTP and can force localhost to HTTPS.
  // Re-enable this when the app is actually served over TLS.
  strictTransportSecurity: false,
});

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

// The landing page is part of the fixed app shell, so it gets the headers too.
app.get('/', fixedHeaders, (req, res) => {
  res.sendFile(path.join(PAGES_DIR, 'index.html'));
});

// FIXED document: strict CSP travels with the HTML.
app.get('/fixed', fixedHeaders, (req, res) => {
  res.cookie('session', 'demo-secret-session-value', { httpOnly: false });
  res.sendFile(path.join(PAGES_DIR, 'fixed.html'));
});

// VULNERABLE document: intentionally no CSP and no security headers, so the
// stored payload can execute. This is the "before" half of the demonstration.
app.get('/vulnerable', (req, res) => {
  res.cookie('session', 'demo-secret-session-value', { httpOnly: false });
  res.sendFile(path.join(PAGES_DIR, 'vulnerable.html'));
});

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

app.get('/api/comments', (req, res) => {
  res.json(listComments());
});

// Vulnerable write path: the body is stored exactly as submitted.
app.post('/api/comments', (req, res) => {
  const author = readString(req.body?.author, MAX_AUTHOR_LENGTH);
  const body = readString(req.body?.body, MAX_BODY_LENGTH);

  if (!author || !body) {
    return res.status(400).json({ error: 'author and body are required' });
  }

  res.status(201).json(createComment(author, body));
});

// Fixed write path: sanitize before storing.
app.post('/api/comments/safe', (req, res) => {
  const author = readString(req.body?.author, MAX_AUTHOR_LENGTH);
  const rawBody = readString(req.body?.body, MAX_BODY_LENGTH);

  if (!author || !rawBody) {
    return res.status(400).json({ error: 'author and body are required' });
  }

  res.status(201).json(createComment(author, sanitizeComment(rawBody)));
});

app.delete('/api/comments', (req, res) => {
  clearComments();
  res.status(204).end();
});

// ---------------------------------------------------------------------------
// Fallbacks
// ---------------------------------------------------------------------------

app.use((req, res) => {
  res.status(404).json({ error: 'not found' });
});

// A malformed JSON body throws before any route runs; answer it as a 400
// instead of letting the request hang.
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
    return res.status(400).json({ error: 'invalid request body' });
  }
  console.error(err);
  res.status(500).json({ error: 'internal server error' });
});

app.listen(PORT, () => {
  console.log(`Vulnerable: http://localhost:${PORT}/vulnerable`);
  console.log(`Fixed:      http://localhost:${PORT}/fixed`);
});
