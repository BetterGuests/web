import { redirect } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';

type Resolve = Parameters<Handle>[0]['resolve'];
import { dev } from '$app/env';
import { SITE_GATE, SITE_PASSWORD } from '$app/env/private';
import {
	EARLY_ACCESS_PATH,
	isGateOn,
	isOpenWhileLocked,
	isShareableWhileLocked
} from '#lib/gate/gate.ts';
import { COUNTRY_HEADER, WAITLIST_PATH, isOpenAbroad, visitorFrom } from '#lib/region/region.ts';
import { API_BASE_URL } from '$app/env/public';
import {
	RECHECKED_PARAM,
	SESSION_CHECK_PATH,
	adminVerdict,
	isAdminPath,
	isAdminRoute,
	sessionTokenFrom
} from '#lib/admin/gate.ts';
import { PASS_COOKIE, hasPass } from '#lib/server/pass.ts';
import { withSecurityHeaders } from '#lib/server/securityHeaders.ts';

const NOT_FOUND = 404;
const PRIVATE_HEADERS = {
	'cache-control': 'private, no-store',
	'x-robots-tag': 'noindex, nofollow'
};

async function notFound(event: RequestEvent): Promise<Response> {
	const page = await event.fetch(new URL('/not-found', event.url));
	return new Response(page.body, {
		status: NOT_FOUND,
		headers: { 'content-type': 'text/html; charset=utf-8', ...PRIVATE_HEADERS }
	});
}

const MCP_PATH = '/api/mcp';
const SERVICE_UNAVAILABLE = 503;

function earlyAccessForAgents(): Response {
	return new Response(
		JSON.stringify({
			jsonrpc: '2.0',
			id: null,
			error: {
				code: -32001,
				message:
					'Better Guests is in early access, so AI browsing is not open yet. It opens when the site launches.'
			}
		}),
		{
			status: SERVICE_UNAVAILABLE,
			headers: { 'content-type': 'application/json', ...PRIVATE_HEADERS }
		}
	);
}

async function guardAdmin(event: RequestEvent, resolve: Resolve): Promise<Response> {
	const verdict = await adminVerdict(sessionTokenFrom(event.cookies.getAll()), (token) =>
		fetch(`${API_BASE_URL.replace(/\/+$/, '')}/api/v1/admin/me`, {
			headers: { Accept: 'application/json', Authorization: `Bearer ${token}` }
		})
	);
	if (verdict === 'recheck' && !event.url.searchParams.has(RECHECKED_PARAM)) {
		const next = `${event.url.pathname}${event.url.search}`;
		redirect(307, `${SESSION_CHECK_PATH}?next=${encodeURIComponent(next)}`);
	}
	if (verdict !== 'admin') return notFound(event);
	const response = await resolve(event);
	for (const [name, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(name, value);
	return response;
}

const route: Handle = async ({ event, resolve }) => {
	const { waitlisted } = visitorFrom(event.request.headers.get(COUNTRY_HEADER));
	event.locals.locked =
		isGateOn({ dev, password: SITE_PASSWORD, setting: SITE_GATE }) &&
		!hasPass(event.cookies.get(PASS_COOKIE), SITE_PASSWORD);

	if (waitlisted) {
		if (!isOpenAbroad(event.url.pathname)) redirect(307, WAITLIST_PATH);
	} else if (event.locals.locked) {
		const { pathname } = event.url;
		// AI assistants can't type the early-access password, so tell them plainly
		// instead of sending them to a page they can't use.
		if (pathname === MCP_PATH) return earlyAccessForAgents();
		if (!isOpenWhileLocked(pathname) && !isShareableWhileLocked(pathname))
			redirect(307, EARLY_ACCESS_PATH);
	}
	if (isAdminPath(event.url.pathname) || isAdminRoute(event.route.id))
		return guardAdmin(event, resolve);
	return resolve(event);
};

export const handle: Handle = async (input) => withSecurityHeaders(await route(input), { dev });
