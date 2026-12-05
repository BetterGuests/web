/**
 * Better Guests for AI assistants: a read-only MCP server (Streamable HTTP,
 * stateless JSON answers). Claude, ChatGPT and other agents can search stays,
 * read one stay, check its dates and price, and read how booking works.
 * Booking itself happens on the site, signed in, so this server never
 * creates, changes or pays for anything.
 */

export const MCP_PROTOCOL = '2025-06-18';
const OLDER_PROTOCOLS = ['2025-03-26', '2024-11-05'];
export const MAX_BATCH = 10;
const MAX_RESULTS = 20;
const DEFAULT_RESULTS = 8;
const MAX_GUESTS = 30;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LISTING_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RpcId = string | number | null;

/** Fetches JSON from the Better Guests API; resolves to {status, body}. */
export type ApiGet = (path: string) => Promise<{ status: number; body: unknown }>;

export interface McpContext {
	/** The site's own address, used in the links handed back, e.g. https://better-guests.com */
	readonly site: string;
	readonly get: ApiGet;
}

type ToolResult = { ok: true; data: Record<string, unknown> } | { ok: false; error: string };

const READ_ONLY = {
	readOnlyHint: true,
	destructiveHint: false,
	idempotentHint: true,
	openWorldHint: false
};

export const tools = [
	{
		name: 'search_stays',
		title: 'Search stays',
		description:
			'Find vacation rentals on Better Guests in a US city, state or area. Give dates (YYYY-MM-DD) and guests to see only homes that fit. Returns each stay with its nightly price and a link to book on Better Guests.',
		inputSchema: {
			type: 'object',
			properties: {
				where: {
					type: 'string',
					description: 'A US city, state or area, e.g. "Gatlinburg" or "Smoky Mountains".'
				},
				check_in: { type: 'string', description: 'Arrival day, YYYY-MM-DD.' },
				check_out: { type: 'string', description: 'Departure day, YYYY-MM-DD.' },
				guests: { type: 'integer', minimum: 1, maximum: MAX_GUESTS },
				max_results: { type: 'integer', minimum: 1, maximum: MAX_RESULTS, default: DEFAULT_RESULTS }
			},
			required: ['where'],
			additionalProperties: false
		},
		annotations: { title: 'Search stays', ...READ_ONLY }
	},
	{
		name: 'get_stay',
		title: 'Stay details',
		description:
			'Read one stay: description, rooms, amenities, house rules, check-in and check-out times, review summary and booking link. Give check_in and check_out to get the exact price for those dates and whether they are free.',
		inputSchema: {
			type: 'object',
			properties: {
				stay_id: { type: 'string', description: 'The id from search_stays.' },
				check_in: { type: 'string', description: 'Arrival day, YYYY-MM-DD.' },
				check_out: { type: 'string', description: 'Departure day, YYYY-MM-DD.' }
			},
			required: ['stay_id'],
			additionalProperties: false
		},
		annotations: { title: 'Stay details', ...READ_ONLY }
	},
	{
		name: 'how_booking_works',
		title: 'How Better Guests works',
		description:
			'How booking, fees, payment, verification and cancellation work on Better Guests. Use it to answer questions about the platform instead of guessing.',
		inputSchema: { type: 'object', properties: {}, additionalProperties: false },
		annotations: { title: 'How Better Guests works', ...READ_ONLY }
	}
] as const;

const INSTRUCTIONS =
	'Search Better Guests stays and read how booking works. Everything here is read-only: to book, send the person the stay link, where they request it signed in. Quote prices only from these tools and never invent availability, prices or reviews.';

const HOW_IT_WORKS = {
	booking:
		'Guests send a request to book from the stay page. The host has 12 hours to answer, or until check-in if that is sooner. Requested dates are held for that guest while the host decides; an unanswered request expires and the dates open again.',
	fees: 'Guests pay no Better Guests service fee. The price is the nightly rate times the nights. Guests with a good record get an automatic discount on later stays.',
	payment:
		'Better Guests does not take guest payments. After the host confirms, the guest pays the host directly.',
	verification:
		'Guests verify before booking, and every host passes an ID review before their first listing goes live. Hosts see a confirmation, not the guest’s documents.',
	cancellation:
		'A guest can withdraw a request before the host answers. Before check-in, either side can cancel a confirmed stay from the trip page.',
	address:
		'The exact address is shared after the stay is confirmed. Search results show the area only.',
	where: 'Better Guests is for stays in the United States.',
	help: 'Help: /help on the site, or support@better-guests.com.'
};

const reply = (id: RpcId | undefined, result: unknown) => ({
	jsonrpc: '2.0',
	id: id ?? null,
	result
});
export const rpcError = (id: RpcId | undefined, code: number, message: string) => ({
	jsonrpc: '2.0',
	id: id ?? null,
	error: { code, message }
});

function record(value: unknown): Record<string, unknown> {
	return value && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};
}
const text = (value: unknown) => (typeof value === 'string' ? value : undefined);
const num = (value: unknown) =>
	typeof value === 'number' && Number.isFinite(value) ? value : undefined;
const dollars = (cents: unknown) =>
	typeof cents === 'number' ? Math.round(cents) / 100 : undefined;

function readDates(args: Record<string, unknown>): {
	checkIn?: string;
	checkOut?: string;
	error?: string;
} {
	const checkIn = text(args.check_in)?.trim();
	const checkOut = text(args.check_out)?.trim();
	if (!checkIn && !checkOut) return {};
	if (!checkIn || !checkOut) return { error: 'Give both check_in and check_out, or neither.' };
	if (
		!DAY.test(checkIn) ||
		!DAY.test(checkOut) ||
		Number.isNaN(Date.parse(checkIn)) ||
		Number.isNaN(Date.parse(checkOut))
	)
		return { error: 'Dates must be real days written YYYY-MM-DD.' };
	if (checkOut <= checkIn) return { error: 'check_out must be after check_in.' };
	return { checkIn, checkOut };
}

function stayLink(site: string, id: string): string {
	return new URL(`/stays/${encodeURIComponent(id)}`, site).toString();
}

function place(location: Record<string, unknown>): string {
	return [text(location.city), text(location.region)].filter(Boolean).join(', ');
}

function summary(site: string, raw: unknown) {
	const stay = record(raw);
	const id = text(stay.id) ?? '';
	return {
		id,
		title: text(stay.title) ?? 'Untitled stay',
		place: place(record(stay.location)),
		kind: [text(stay.type)?.replace(/_/g, ' '), text(stay.property_type)]
			.filter(Boolean)
			.join(', '),
		max_guests: num(stay.max_guests),
		bedrooms: num(stay.bedrooms),
		beds: num(stay.beds),
		bathrooms: num(stay.bathrooms),
		nightly_price_usd: dollars(record(stay.price).nightly_cents),
		minimum_nights: num(stay.minimum_nights),
		url: stayLink(site, id)
	};
}

async function searchStays(
	context: McpContext,
	args: Record<string, unknown>
): Promise<ToolResult> {
	const where = text(args.where)?.trim() ?? '';
	if (!where) return { ok: false, error: 'Say where to search, for example "Gatlinburg".' };
	if (where.length > 120) return { ok: false, error: 'Keep "where" under 120 characters.' };
	const dates = readDates(args);
	if (dates.error) return { ok: false, error: dates.error };
	const guests = num(args.guests);
	if (guests !== undefined && (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS))
		return { ok: false, error: `guests must be a whole number from 1 to ${MAX_GUESTS}.` };
	const wanted = num(args.max_results) ?? DEFAULT_RESULTS;
	const limit = Math.min(MAX_RESULTS, Math.max(1, Math.floor(wanted)));

	const query = new URLSearchParams({ q: where });
	if (guests) query.set('guests', String(guests));
	if (dates.checkIn && dates.checkOut) {
		query.set('check_in', dates.checkIn);
		query.set('check_out', dates.checkOut);
	}
	const { status, body } = await context.get(`/api/v1/listings/search?${query}`);
	if (status !== 200)
		return { ok: false, error: 'Search is not available right now. Try again shortly.' };
	const result = record(body);
	const destination = record(result.destination);
	const listings = Array.isArray(result.listings) ? result.listings : [];
	const counts = record(result.counts);
	const found = num(counts.matching) ?? listings.length;
	return {
		ok: true,
		data: {
			searched: text(destination.label) ?? where,
			...(text(destination.corrected_from)
				? { corrected_from: text(destination.corrected_from) }
				: {}),
			found,
			showing: Math.min(limit, listings.length),
			...(dates.checkIn ? { check_in: dates.checkIn, check_out: dates.checkOut } : {}),
			...(guests ? { guests } : {}),
			stays: listings.slice(0, limit).map((stay) => summary(context.site, stay)),
			...(found === 0
				? {
						note: 'No stays matched. Try a nearby city, the state name, other dates or fewer guests.'
					}
				: {}),
			more: found > limit ? stayMapLink(context.site, where) : undefined
		}
	};
}

function stayMapLink(site: string, where: string): string {
	const url = new URL('/map', site);
	url.searchParams.set('where', where);
	return url.toString();
}

async function getStay(context: McpContext, args: Record<string, unknown>): Promise<ToolResult> {
	const id = text(args.stay_id)?.trim() ?? '';
	if (!LISTING_ID.test(id)) return { ok: false, error: 'stay_id must be an id from search_stays.' };
	const dates = readDates(args);
	if (dates.error) return { ok: false, error: dates.error };
	const path = `/api/v1/listings/${encodeURIComponent(id)}`;
	const [listing, reviews] = await Promise.all([
		context.get(path),
		context.get(`${path}/reviews/summary`)
	]);
	if (listing.status === 404)
		return { ok: false, error: 'That stay was not found. It may have been taken down.' };
	if (listing.status !== 200)
		return { ok: false, error: 'Stay details are not available right now. Try again shortly.' };
	const stay = record(listing.body);
	const review = reviews.status === 200 ? record(reviews.body) : {};
	const data: Record<string, unknown> = {
		...summary(context.site, stay),
		description: text(stay.description) ?? '',
		host: text(stay.host_name),
		check_in_time: text(stay.check_in_time),
		check_out_time: text(stay.check_out_time),
		amenities: Array.isArray(stay.amenities)
			? stay.amenities.filter((a) => typeof a === 'string')
			: [],
		house_rules: Array.isArray(stay.rules)
			? stay.rules.map((rule) => text(record(rule).title)).filter(Boolean)
			: [],
		reviews: {
			count: num(review.review_count) ?? 0,
			...(num(review.average) !== undefined ? { average_rating: num(review.average) } : {})
		}
	};
	if (dates.checkIn && dates.checkOut)
		data.dates = await priceDates(context, id, dates.checkIn, dates.checkOut);
	return { ok: true, data };
}

async function priceDates(context: McpContext, id: string, checkIn: string, checkOut: string) {
	const base = `/api/v1/listings/${encodeURIComponent(id)}`;
	const [booked, quote] = await Promise.all([
		context.get(`${base}/booked-dates`),
		context.get(`${base}/quote?${new URLSearchParams({ starts_on: checkIn, ends_on: checkOut })}`)
	]);
	const taken =
		booked.status === 200 && Array.isArray(record(booked.body).booked)
			? (record(booked.body).booked as unknown[]).some((range) => {
					const r = record(range);
					const start = text(r.starts_on);
					const end = text(r.ends_on);
					return !!start && !!end && start < checkOut && end > checkIn;
				})
			: undefined;
	const q = record(quote.body);
	if (quote.status !== 200)
		return {
			check_in: checkIn,
			check_out: checkOut,
			available: taken === undefined ? undefined : !taken,
			price: text(q.error) ?? 'No price for these dates.'
		};
	const nights = Array.isArray(q.nights) ? q.nights.length : undefined;
	const minimum = num(q.minimum_nights);
	return {
		check_in: checkIn,
		check_out: checkOut,
		available: taken === undefined ? undefined : !taken,
		nights,
		total_usd: dollars(q.total_cents),
		...(num(q.discount_cents) ? { discount_usd: dollars(q.discount_cents) } : {}),
		...(minimum && nights !== undefined && nights < minimum
			? { note: `This stay needs at least ${minimum} nights.` }
			: {}),
		fees: 'No Better Guests service fee.'
	};
}

async function callTool(context: McpContext, name: string, rawArgs: unknown): Promise<ToolResult> {
	const args = record(rawArgs);
	switch (name) {
		case 'search_stays':
			return searchStays(context, args);
		case 'get_stay':
			return getStay(context, args);
		case 'how_booking_works':
			return {
				ok: true,
				data: {
					...HOW_IT_WORKS,
					help: HOW_IT_WORKS.help.replace('/help', new URL('/help', context.site).toString())
				}
			};
		default:
			return { ok: false, error: `Unknown tool: ${name}` };
	}
}

/** Answers one JSON-RPC message; null for a notification (no answer). */
export async function handleRpc(context: McpContext, raw: unknown): Promise<unknown> {
	const message = record(raw);
	const rawId = message.id;
	const id: RpcId | undefined =
		typeof rawId === 'string' || typeof rawId === 'number' || rawId === null ? rawId : undefined;
	const method = text(message.method);
	if (message.jsonrpc !== '2.0' || !method) return rpcError(id, -32600, 'Invalid request');
	const params = record(message.params);
	switch (method) {
		case 'initialize': {
			const asked = text(params.protocolVersion);
			return reply(id, {
				protocolVersion: asked && OLDER_PROTOCOLS.includes(asked) ? asked : MCP_PROTOCOL,
				capabilities: { tools: { listChanged: false } },
				serverInfo: { name: 'better-guests', title: 'Better Guests', version: '2.0.0' },
				instructions: INSTRUCTIONS
			});
		}
		case 'ping':
			return reply(id, {});
		case 'tools/list':
			return reply(id, { tools });
		case 'tools/call': {
			const result = await callTool(context, text(params.name) ?? '', params.arguments);
			if (!result.ok)
				return reply(id, {
					content: [{ type: 'text', text: result.error }],
					isError: true
				});
			return reply(id, {
				content: [{ type: 'text', text: JSON.stringify(result.data, null, 1) }],
				structuredContent: result.data,
				isError: false
			});
		}
		default:
			if (id === undefined) return null;
			return rpcError(id, -32601, `Method not found: ${method}`);
	}
}
