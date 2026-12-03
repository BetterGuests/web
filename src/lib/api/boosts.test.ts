import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseOverview } from '#lib/api/boostParsing.ts';

void test('overview keeps known placements and drops unknown ones', () => {
	const overview = parseOverview({
		tiers: [
			{
				level: 2,
				key: 'featured',
				name: 'Featured',
				price_cents: 4995,
				placements: ['search', 'map', 'home', 'footer']
			}
		],
		boosts: [
			{
				id: 'b1',
				listing_id: 'l1',
				tier: 'featured',
				tier_level: 2,
				price_cents: 4995,
				auto_renew: true,
				starts_at: '2026-12-03T00:00:00Z',
				ends_at: '2027-01-02T00:00:00Z'
			}
		]
	});
	assert.deepEqual(
		overview.tiers.map((tier) => tier.placements),
		[['search', 'map', 'home']]
	);
	assert.deepEqual(
		overview.boosts.map((boost) => [boost.listingId, boost.autoRenew]),
		[['l1', true]]
	);
});

void test('an empty reply is an empty overview', () => {
	assert.deepEqual(parseOverview({}), { tiers: [], boosts: [] });
});
