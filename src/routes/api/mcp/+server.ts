import { API_BASE_URL } from '$app/env/public';
import { MAX_BATCH, handleRpc, rpcError, type McpContext } from '#lib/agents/mcp.ts';
import { createAttemptLimiter } from '#lib/server/attempts.ts';
import type { RequestHandler } from './$types';

const CALLS_PER_MINUTE = 60;
const MAX_BODY_BYTES = 64 * 1024;
const API_TIMEOUT_MS = 10_000;
const calls = createAttemptLimiter(CALLS_PER_MINUTE, 60_000);
const NO_STORE = { 'cache-control': 'no-store' };

function context(fetcher: typeof fetch, origin: string): McpContext {
	const base = API_BASE_URL.replace(/\/+$/, '');
	return {
		site: origin,
		get: async (path) => {
			const response = await fetcher(`${base}${path}`, {
				headers: { Accept: 'application/json' },
				signal: AbortSignal.timeout(API_TIMEOUT_MS)
			});
			const body: unknown = await response.json().catch(() => null);
			return { status: response.status, body };
		}
	};
}

const limited = () =>
	Response.json(rpcError(null, -32000, 'Too many requests. Wait a minute and try again.'), {
		status: 429,
		headers: { 'retry-after': '60', ...NO_STORE }
	});

/** Answers MCP JSON-RPC over Streamable HTTP, one stateless JSON answer per POST. */
export const POST: RequestHandler = async ({ request, fetch, url, getClientAddress }) => {
	const who = `mcp:${getClientAddress()}`;
	if (!calls.allow(who)) return limited();
	const length = Number(request.headers.get('content-length') ?? 0);
	if (length > MAX_BODY_BYTES)
		return Response.json(rpcError(null, -32600, 'Request too large'), { status: 413 });
	let body: unknown;
	try {
		const raw = await request.text();
		if (raw.length > MAX_BODY_BYTES)
			return Response.json(rpcError(null, -32600, 'Request too large'), { status: 413 });
		body = JSON.parse(raw);
	} catch {
		return Response.json(rpcError(null, -32700, 'Parse error'), { status: 400 });
	}
	const batch: unknown[] = Array.isArray(body) ? body : [body];
	if (batch.length === 0 || batch.length > MAX_BATCH)
		return Response.json(rpcError(null, -32600, `Send 1 to ${MAX_BATCH} requests at once.`), {
			status: 400
		});
	// Each message in a batch spends one of the caller's calls (the first was spent above).
	for (let i = 1; i < batch.length; i++) if (!calls.allow(who)) return limited();

	const ctx = context(fetch, url.origin);
	const answers: unknown[] = [];
	for (const message of batch) {
		try {
			const answer = await handleRpc(ctx, message);
			if (answer) answers.push(answer);
		} catch {
			answers.push(
				rpcError(null, -32603, 'Better Guests could not answer just now. Try again shortly.')
			);
		}
	}
	if (answers.length === 0) return new Response(null, { status: 202 });
	return Response.json(Array.isArray(body) ? answers : answers[0], { headers: NO_STORE });
};

/** There is no server-sent stream: this server only answers POSTs. */
export const GET: RequestHandler = ({ url }) =>
	new Response(
		`Better Guests MCP server. Add ${url.origin}/api/mcp to Claude or ChatGPT as a connector; see ${url.origin}/ai.`,
		{ status: 405, headers: { allow: 'POST', 'content-type': 'text/plain; charset=utf-8' } }
	);
