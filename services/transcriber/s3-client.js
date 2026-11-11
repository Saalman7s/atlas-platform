#!/usr/bin/env node
'use strict';

/**
 * services/transcriber/s3-client.js — card 6 (SMO-M49,
 * docs/smart-org/tasks/meeting-assistant/PLAN.md §4): the one place this
 * service talks to MinIO/S3. This service is zero-npm-runtime-dependency
 * BY DESIGN (see server.js's own header comment and card 19's rationale —
 * adding a dependency here touches a shared pnpm-lock.yaml importer entry
 * no single card owns outright), so this card's own "a signed fetch" option
 * is the one taken: a hand-rolled AWS Signature V4 client over node:http(s)
 * only, good for exactly the three operations the batch job needs — list,
 * get, put — against a single bucket/prefix at a time. Not a general S3
 * SDK: no multipart upload, no retries beyond what the caller does, no
 * streaming (every object here is small — a 60s Opus part or a JSON/MD/SRT
 * transcript, never the multi-GB objects a real SDK exists for).
 *
 * Env (see README.md "Env" table for the full picture):
 *   TRANSCRIBER_S3_ENDPOINT    required — host only, no scheme/port
 *   TRANSCRIBER_S3_PORT        default 9000
 *   TRANSCRIBER_S3_USE_SSL     default "false"
 *   TRANSCRIBER_S3_ACCESS_KEY  required
 *   TRANSCRIBER_S3_SECRET_KEY  required
 *   TRANSCRIBER_S3_REGION      default "us-east-1" (MinIO ignores region
 *                               correctness but SigV4 still needs *a* value
 *                               on both sides of the signature)
 *
 * Deliberately read lazily (readS3ConfigFromEnv(), called only from inside
 * the /jobs handlers) rather than at module load / server startup — every
 * OTHER check in this directory (run.js, host-memavail.check.js,
 * live.check.js) spawns server.js with no S3 env at all, and the card's own
 * pass criterion is that those stay green untouched.
 */

const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');

const EMPTY_SHA256 = crypto.createHash('sha256').update('').digest('hex');

function readS3ConfigFromEnv() {
  const endpoint = process.env.TRANSCRIBER_S3_ENDPOINT;
  const accessKey = process.env.TRANSCRIBER_S3_ACCESS_KEY;
  const secretKey = process.env.TRANSCRIBER_S3_SECRET_KEY;
  if (!endpoint || !accessKey || !secretKey) return null;
  return {
    endpoint,
    port: Number(process.env.TRANSCRIBER_S3_PORT) || 9000,
    useSSL: process.env.TRANSCRIBER_S3_USE_SSL === 'true',
    accessKey,
    secretKey,
    region: process.env.TRANSCRIBER_S3_REGION || 'us-east-1',
  };
}

/** RFC 3986 percent-encoding — `encodeURIComponent` leaves `! * ' ( )`
 * unescaped, which AWS's canonical-request spec requires encoded too. */
function rfc3986(str) {
  return encodeURIComponent(str).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Encodes a `/`-joined path segment-by-segment, keeping `/` itself
 * literal — object keys are the only thing here that can contain `/`. */
function encodePath(pathname) {
  return pathname
    .split('/')
    .map((seg) => (seg === '' ? '' : rfc3986(seg)))
    .join('/');
}

function canonicalQueryString(query) {
  const keys = Object.keys(query).sort();
  return keys.map((k) => `${rfc3986(k)}=${rfc3986(String(query[k]))}`).join('&');
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(bufOrStr) {
  return crypto.createHash('sha256').update(bufOrStr).digest('hex');
}

/** One signed HTTP round trip. `query` and `headers` are plain objects
 * (never arrays — none of the three operations this client needs ever
 * repeats a header or query key). Resolves with `{statusCode, headers,
 * body}`; never rejects on a non-2xx status — callers decide what counts
 * as an error (a 404 from `getObject` is routine: "this key does not
 * exist yet"). */
function s3Request(config, { method, bucket, key, query = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const payload = body || Buffer.alloc(0);
    const payloadHash = body ? sha256Hex(payload) : EMPTY_SHA256;

    const now = new Date();
    const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const dateStamp = amzDate.slice(0, 8);

    const host = `${config.endpoint}:${config.port}`;
    const pathname = key ? `/${bucket}/${key}` : `/${bucket}`;
    const canonicalUri = encodePath(pathname) || '/';
    const canonicalQuery = canonicalQueryString(query);

    const canonicalHeadersObj = {
      host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    const signedHeaderNames = Object.keys(canonicalHeadersObj).sort();
    const canonicalHeaders = signedHeaderNames.map((h) => `${h}:${canonicalHeadersObj[h]}\n`).join('');
    const signedHeaders = signedHeaderNames.join(';');

    const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join(
      '\n',
    );

    const credentialScope = `${dateStamp}/${config.region}/s3/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256Hex(canonicalRequest)].join('\n');

    const kDate = hmac(`AWS4${config.secretKey}`, dateStamp);
    const kRegion = hmac(kDate, config.region);
    const kService = hmac(kRegion, 's3');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = hmac(kSigning, stringToSign).toString('hex');

    const authorization =
      `AWS4-HMAC-SHA256 Credential=${config.accessKey}/${credentialScope}, ` +
      `SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const queryStr = canonicalQuery ? `?${canonicalQuery}` : '';
    const transport = config.useSSL ? https : http;
    const req = transport.request(
      {
        protocol: config.useSSL ? 'https:' : 'http:',
        hostname: config.endpoint,
        port: config.port,
        method,
        path: `${canonicalUri}${queryStr}`,
        headers: {
          host,
          'x-amz-content-sha256': payloadHash,
          'x-amz-date': amzDate,
          authorization,
          'content-length': String(payload.length),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      },
    );
    req.on('error', reject);
    if (payload.length > 0) req.write(payload);
    req.end();
  });
}

/** Lists every key under `prefix` in `bucket`, paginating on
 * `IsTruncated`/`NextContinuationToken` (regex-extracted — no XML
 * dependency, and MinIO's ListObjectsV2 response shape is fixed enough
 * that this is safe for the keys this job ever produces). Sorted
 * lexicographically, which is also numeric order for the zero-padded
 * `part-NNNN.*` naming card 2's archive stream uses. */
async function listObjects(config, bucket, prefix) {
  const keys = [];
  let continuationToken = null;
  for (;;) {
    const query = { 'list-type': '2', prefix };
    if (continuationToken) query['continuation-token'] = continuationToken;
    const res = await s3Request(config, { method: 'GET', bucket, key: null, query });
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Object.assign(new Error(`S3 ListObjectsV2 failed: HTTP ${res.statusCode}`), {
        code: 's3_error',
        statusCode: res.statusCode,
      });
    }
    const xml = res.body.toString('utf8');
    for (const m of xml.matchAll(/<Key>([^<]*)<\/Key>/g)) keys.push(m[1]);
    const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml);
    const tokenMatch = xml.match(/<NextContinuationToken>([^<]*)<\/NextContinuationToken>/);
    if (!truncated || !tokenMatch) break;
    continuationToken = tokenMatch[1];
  }
  return keys.sort();
}

/** `null` on a 404/NoSuchKey — routine ("not written yet"), never thrown. */
async function getObject(config, bucket, key) {
  const res = await s3Request(config, { method: 'GET', bucket, key });
  if (res.statusCode === 404) return null;
  if (res.statusCode < 200 || res.statusCode >= 300) {
    throw Object.assign(new Error(`S3 GetObject failed: HTTP ${res.statusCode}`), {
      code: 's3_error',
      statusCode: res.statusCode,
    });
  }
  return res.body;
}

async function putObject(config, bucket, key, buffer, contentType) {
  const res = await s3Request(config, {
    method: 'PUT',
    bucket,
    key,
    body: buffer,
    query: {},
  });
  if (res.statusCode < 200 || res.statusCode >= 300) {
    throw Object.assign(new Error(`S3 PutObject failed: HTTP ${res.statusCode} body=${res.body.toString('utf8').slice(0, 300)}`), {
      code: 's3_error',
      statusCode: res.statusCode,
    });
  }
  void contentType; // kept for signature symmetry with @atlas/s3's upload(); MinIO defaults content-type from the key extension if omitted, which is fine for this job's own fixed filenames.
}

/** Not used by the job pipeline itself — the panel's own
 * `lib/meetings/storage.ts` (card 6's other half, `@atlas/s3`) already
 * calls `ensureBucket` before it ever writes a part, so by the time a job
 * exists the bucket is guaranteed to exist. Exported anyway for
 * `__checks__/jobs.check.js`, which talks to the REAL dev MinIO
 * (`atlas-minio-dev`) and needs to create its own scratch bucket. */
async function ensureBucket(config, bucket) {
  const head = await s3Request(config, { method: 'HEAD', bucket, key: null });
  if (head.statusCode === 200) return;
  const res = await s3Request(config, { method: 'PUT', bucket, key: null });
  if (res.statusCode < 200 || res.statusCode >= 300) {
    throw Object.assign(new Error(`S3 create bucket failed: HTTP ${res.statusCode} body=${res.body.toString('utf8').slice(0, 300)}`), {
      code: 's3_error',
      statusCode: res.statusCode,
    });
  }
}

/** Test/cleanup convenience only (see `ensureBucket`'s own note) — the job
 * pipeline never deletes anything. */
async function deleteObject(config, bucket, key) {
  const res = await s3Request(config, { method: 'DELETE', bucket, key });
  if (res.statusCode !== 204 && res.statusCode !== 200 && res.statusCode !== 404) {
    throw Object.assign(new Error(`S3 DeleteObject failed: HTTP ${res.statusCode}`), {
      code: 's3_error',
      statusCode: res.statusCode,
    });
  }
}

module.exports = { readS3ConfigFromEnv, listObjects, getObject, putObject, ensureBucket, deleteObject };
