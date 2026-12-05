import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleRpc, tools, type McpContext } from '#lib/agents/mcp.ts';

const ID = '7832e2de-711d-4295-b8be-e68839bce43f';
const STAY = {
	id: ID,
	title: 'Desert House',
	description: 'A quiet house.',
	host_name: 'Ana',
	location: { city: 'Phoenix', region: 'Arizona' },
	type: 'entire_place',
	property_type: 'house',
	max_guests: 4,
	bedrooms: 2,
	beds: 2,
	bathrooms: 1.5,
	minimum_nights: 2,
	check_in_time: '15:00',
	check_out_time: '11:00',
	price: { nightly_cents: 12000, currency: 'USD' },
	amenities: ['wifi'],
	rules: [{ title: 'No smoking indoors' }]
};

function fakeApi(routes: Record<string, { status: number; body: unknown }>) {
	const asked: string[] = [];
	const context: McpContext = {
		site: 'https://better-guests.com',
		get: (path) => {
			asked.push(path);
			const hit = Object.entries(routes).find(([prefix]) => path.startsWith(prefix));
			return Promise.resolve(hit ? hit[1] : { status: 404, body: { error: 'not found' } });
		}
	};
	return { context, asked };
}

const call = (context: McpContext, name: string, args: unknown) =>
	handleRpc(context, {
		jsonrpc: '2.0',
		id: 1,
		method: 'tools/call',
		params: { name, arguments: args }
	}) as Promise<{
		result: {
			isError: boolean;
			structuredContent?: Record<string, unknown>;
			content: { text: string }[];
		};
	}>;

void test('initialize names the server and offers tools', async () => {
	const { context } = fakeApi({});
	const answer = (await handleRpc(context, {
		jsonrpc: '2.0',
		id: 0,
		method: 'initialize',
		params: { protocolVersion: '2025-03-26' }
	})) as { result: { protocolVersion: string; serverInfo: { name: string } } };
	assert.equal(answer.result.protocolVersion, '2025-03-26');
	assert.equal(answer.result.serverInfo.name, 'better-guests');
});

void test('every tool is marked read-only', () => {
	for (const tool of tools) assert.equal(tool.annotations.readOnlyHint, true);
});

void test('notifications get no answer and junk gets an invalid-request error', async () => {
	const { context } = fakeApi({});
	assert.equal(
		await handleRpc(context, { jsonrpc: '2.0', method: 'notifications/initialized' }),
		null
	);
	const junk = (await handleRpc(context, 'hello')) as { error: { code: number } };
	assert.equal(junk.error.code, -32600);
});

void test('search sends place, guests and dates, and links each stay', async () => {
	const { context, asked } = fakeApi({
		'/api/v1/listings/search': {
			status: 200,
			body: {
				status: 'ok',
				destination: { label: 'Phoenix, Arizona' },
				counts: { matching: 1 },
				listings: [STAY]
			}
		}
	});
	const answer = await call(context, 'search_stays', {
		where: 'Phoenix',
		guests: 2,
		check_in: '2027-01-10',
		check_out: '2027-01-13'
	});
	assert.equal(answer.result.isError, false);
	assert.match(asked[0] ?? '', /q=Phoenix&guests=2&check_in=2027-01-10&check_out=2027-01-13/);
	const stays = answer.result.structuredContent?.stays as Record<string, unknown>[];
	assert.equal(stays.at(0)?.url, `https://better-guests.com/stays/${ID}`);
	assert.equal(stays.at(0)?.nightly_price_usd, 120);
});

void test('bad dates are refused before the API is asked', async () => {
	const { context, asked } = fakeApi({});
	const answer = await call(context, 'search_stays', {
		where: 'Phoenix',
		check_in: '2027-01-13',
		check_out: '2027-01-10'
	});
	assert.equal(answer.result.isError, true);
	assert.equal(asked.length, 0);
});

void test('a stay with dates reports the price, availability and the minimum stay', async () => {
	const { context } = fakeApi({
		[`/api/v1/listings/${ID}/reviews/summary`]: {
			status: 200,
			body: { review_count: 3, average: 4.7 }
		},
		[`/api/v1/listings/${ID}/booked-dates`]: {
			status: 200,
			body: { booked: [{ starts_on: '2027-01-11', ends_on: '2027-01-12' }] }
		},
		[`/api/v1/listings/${ID}/quote`]: {
			status: 200,
			body: { nights: [{}], total_cents: 12000, minimum_nights: 2 }
		},
		[`/api/v1/listings/${ID}`]: { status: 200, body: STAY }
	});
	const answer = await call(context, 'get_stay', {
		stay_id: ID,
		check_in: '2027-01-10',
		check_out: '2027-01-11'
	});
	const data = answer.result.structuredContent ?? {};
	assert.deepEqual(data.house_rules, ['No smoking indoors']);
	assert.deepEqual(data.reviews, { count: 3, average_rating: 4.7 });
	const dates = data.dates as Record<string, unknown>;
	assert.equal(dates.available, true);
	assert.equal(dates.total_usd, 120);
	assert.match(String(dates.note), /at least 2 nights/);
});

void test('overlapping booked dates are reported as unavailable', async () => {
	const { context } = fakeApi({
		[`/api/v1/listings/${ID}/reviews/summary`]: { status: 200, body: { review_count: 0 } },
		[`/api/v1/listings/${ID}/booked-dates`]: {
			status: 200,
			body: { booked: [{ starts_on: '2027-01-11', ends_on: '2027-01-14' }] }
		},
		[`/api/v1/listings/${ID}/quote`]: {
			status: 200,
			body: { nights: [{}, {}], total_cents: 24000 }
		},
		[`/api/v1/listings/${ID}`]: { status: 200, body: STAY }
	});
	const answer = await call(context, 'get_stay', {
		stay_id: ID,
		check_in: '2027-01-10',
		check_out: '2027-01-12'
	});
	assert.equal(
		(answer.result.structuredContent?.dates as Record<string, unknown>).available,
		false
	);
});

void test('an unknown stay id is refused without calling the API', async () => {
	const { context, asked } = fakeApi({});
	const answer = await call(context, 'get_stay', { stay_id: '../admin' });
	assert.equal(answer.result.isError, true);
	assert.equal(asked.length, 0);
});
