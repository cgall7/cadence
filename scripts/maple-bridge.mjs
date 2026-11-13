#!/usr/bin/env node
/**
 * Cadence's zero-dependency MCP STDIO bridge for Maple Agent Mode.
 * Credentials are read from the process environment and are never logged.
 * See docs/MAPLE.md. Requires Node.js 22.13 or newer.
 */
import { TextDecoder } from 'node:util';

const PRODUCTION_URL = 'https://form-health-colin.arnoldinstructor.chatgpt.site/mcp';
const MAX_REQUEST_BYTES = 256 * 1024;
const MAX_RESPONSE_BYTES = 1024 * 1024;
const MAX_QUEUED_MESSAGES = 16;
const REQUEST_TIMEOUT_MS = 25_000;

function configuration() {
  const endpoint = process.env.FORM_MCP_URL;
  const formToken = process.env.FORM_MCP_TOKEN;
  const siteToken = process.env.FORM_SITE_ACCESS_TOKEN;
  if (!endpoint || !formToken || !siteToken) {
    throw new Error('Set FORM_MCP_URL, FORM_MCP_TOKEN, and FORM_SITE_ACCESS_TOKEN before starting the bridge.');
  }
  let url;
  try { url = new URL(endpoint); } catch { throw new Error('FORM_MCP_URL is invalid.'); }
  const localAllowed = process.env.FORM_MCP_ALLOW_LOCAL === '1'
    && url.protocol === 'http:'
    && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
    && url.pathname === '/mcp';
  if (url.username || url.password || url.search || url.hash || (url.href !== PRODUCTION_URL && !localAllowed)) {
    throw new Error('FORM_MCP_URL must be the exact published Cadence /mcp URL. Local development requires FORM_MCP_ALLOW_LOCAL=1 and a loopback /mcp URL.');
  }
  if (!/^form_[A-Za-z0-9_-]{20,4090}$/.test(formToken)) {
    throw new Error('FORM_MCP_TOKEN must be the one-time Cadence integration token, without a Bearer prefix.');
  }
  if (siteToken.length < 16 || siteToken.length > 8192 || /\s|[\x00-\x1f\x7f]/.test(siteToken)) {
    throw new Error('FORM_SITE_ACCESS_TOKEN is invalid; supply only the Site access token, without a Bearer prefix.');
  }
  return { endpoint: url.href, formToken, siteToken };
}

let config;
try { config = configuration(); } catch (error) {
  process.stderr.write(`Cadence MCP bridge: ${error.message}\n`);
  process.exit(1);
}

let protocolVersion;
let inputBuffer = '';
let running = false;
let inputEnded = false;
let stopping = false;
let currentController;
const queue = [];
const decoder = new TextDecoder('utf-8', { fatal: true });

function write(message) {
  return new Promise((resolve, reject) => {
    process.stdout.write(`${JSON.stringify(message)}\n`, (error) => error ? reject(error) : resolve());
  });
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function stop(message) {
  if (stopping) return;
  stopping = true;
  if (message) process.stderr.write(`Cadence MCP bridge: ${message}\n`);
  currentController?.abort();
  process.exitCode = 1;
  process.stdin.destroy();
  queue.length = 0;
}

async function readBounded(response) {
  if (Number(response.headers.get('content-length')) > MAX_RESPONSE_BYTES) {
    await response.body?.cancel();
    throw new Error('The server response exceeded the bridge limit.');
  }
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error('The server response exceeded the bridge limit.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
}

async function forward(message) {
  const notification = !Object.hasOwn(message, 'id');
  const controller = new AbortController();
  currentController = controller;
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${config.formToken}`,
      'OAI-Sites-Authorization': `Bearer ${config.siteToken}`,
    };
    if (protocolVersion) headers['MCP-Protocol-Version'] = protocolVersion;
    const response = await fetch(config.endpoint, {
      method: 'POST', headers, body: JSON.stringify(message),
      redirect: 'error', signal: controller.signal,
    });
    if (!response.ok) {
      await response.body?.cancel();
      const reason = response.status === 401 || response.status === 403
        ? 'Access denied. Check the Cadence token, its expiry and scope, and the separate Site access token.'
        : `The Cadence endpoint returned HTTP ${response.status}.`;
      throw new Error(reason);
    }
    if (notification) {
      await response.body?.cancel();
      return;
    }
    if (!response.headers.get('content-type')?.includes('application/json')) {
      await response.body?.cancel();
      throw new Error('Expected a JSON MCP response. Check the endpoint and private Site access.');
    }
    let result;
    try { result = JSON.parse(await readBounded(response)); }
    catch { throw new Error('The Cadence endpoint did not return a valid bounded JSON response.'); }
    const hasResult = result && Object.hasOwn(result, 'result');
    const hasError = result && Object.hasOwn(result, 'error');
    if (!result || Array.isArray(result) || result.jsonrpc !== '2.0' || result.id !== message.id || hasResult === hasError) {
      throw new Error('The Cadence endpoint returned an invalid MCP response.');
    }
    if (message.method === 'initialize' && typeof result.result?.protocolVersion === 'string') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(result.result.protocolVersion)) throw new Error('Invalid negotiated MCP version.');
      protocolVersion = result.result.protocolVersion;
    }
    await write(result);
  } catch (error) {
    if (stopping) return;
    // Never print request bodies, headers, URLs, raw network errors, or credentials.
    const safeMessages = [
      'Access denied. Check the Cadence token, its expiry and scope, and the separate Site access token.',
      'Expected a JSON MCP response. Check the endpoint and private Site access.',
      'The Cadence endpoint did not return a valid bounded JSON response.',
      'The Cadence endpoint returned an invalid MCP response.',
      'Invalid negotiated MCP version.',
    ];
    const detail = controller.signal.aborted ? 'The Cadence request timed out.'
      : safeMessages.includes(error.message) || /^The Cadence endpoint returned HTTP \d{3}\.$/.test(error.message)
        ? error.message : 'Unable to reach Cadence. Check connectivity and configuration.';
    if (notification) process.stderr.write(`Cadence MCP bridge: ${detail}\n`);
    else await write(rpcError(message.id, -32000, detail));
  } finally {
    clearTimeout(timeout);
    currentController = undefined;
  }
}

async function drain() {
  if (running || stopping) return;
  running = true;
  try {
    while (queue.length && !stopping) {
      const line = queue.shift();
      let message;
      try { message = JSON.parse(line); }
      catch { await write(rpcError(null, -32700, 'Invalid JSON.')); continue; }
      const hasId = message && Object.hasOwn(message, 'id');
      const validId = !hasId || typeof message.id === 'string' || (typeof message.id === 'number' && Number.isFinite(message.id));
      if (!message || Array.isArray(message) || message.jsonrpc !== '2.0'
        || typeof message.method !== 'string' || !message.method.length || message.method.length > 256 || !validId) {
        await write(rpcError(null, -32600, 'Invalid JSON-RPC request.'));
        continue;
      }
      await forward(message);
    }
  } finally {
    running = false;
    if (inputEnded && !queue.length) process.stdin.destroy();
  }
}

function consume(text, final = false) {
  inputBuffer += text;
  for (;;) {
    const newline = inputBuffer.indexOf('\n');
    if (newline < 0) break;
    const line = inputBuffer.slice(0, newline).replace(/\r$/, '');
    inputBuffer = inputBuffer.slice(newline + 1);
    if (Buffer.byteLength(line, 'utf8') > MAX_REQUEST_BYTES) return stop('An MCP message exceeded the input limit.');
    if (line.trim()) {
      if (queue.length >= MAX_QUEUED_MESSAGES) return stop('Too many queued MCP messages.');
      queue.push(line);
    }
  }
  if (Buffer.byteLength(inputBuffer, 'utf8') > MAX_REQUEST_BYTES) return stop('An MCP message exceeded the input limit.');
  if (final && inputBuffer.trim()) {
    if (queue.length >= MAX_QUEUED_MESSAGES) return stop('Too many queued MCP messages.');
    queue.push(inputBuffer);
    inputBuffer = '';
  }
  drain().catch(() => stop('Protocol output failed.'));
}

process.stdin.on('data', (chunk) => {
  try { consume(decoder.decode(chunk, { stream: true })); }
  catch { stop('MCP input must use valid UTF-8.'); }
});
process.stdin.on('end', () => {
  inputEnded = true;
  try { consume(decoder.decode(), true); }
  catch { stop('MCP input must use valid UTF-8.'); }
});
process.stdin.on('error', () => stop('Protocol input failed.'));
process.stdout.on('error', () => stop('Protocol output failed.'));
process.once('SIGINT', () => stop());
process.once('SIGTERM', () => stop());
