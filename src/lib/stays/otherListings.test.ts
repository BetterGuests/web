import assert from 'node:assert/strict';
import test from 'node:test';
import {
	AIRBNB_GUEST_FEE_BPS,
	airbnbRoomUrl,
	checkElsewhere,
	elsewhereFrom,
	emptyElsewhere
} from './otherListings.ts';

void test('Airbnb room links in any common shape become one clean link', () => {
	for (const raw of [
		'airbnb.com/rooms/123',
		'https://www.airbnb.co.uk/rooms/123?adults=2',
		'http://m.airbnb.ca/rooms/plus/123/'
	]) {
		assert.equal(airbnbRoomUrl(raw), 'https://www.airbnb.com/rooms/123', raw);
	}
	assert.equal(airbnbRoomUrl('https://www.airbnb.com/s/Austin/homes'), null);
	assert.equal(airbnbRoomUrl('https://airbnb.evil.com/rooms/123'), null);
});

void test('a host listed only here saves nothing', () => {
	assert.deepEqual(checkElsewhere(emptyElsewhere(15000)), {
		ok: true,
		airbnb: null,
		calendarUrl: ''
	});
});

void test('Airbnb details are checked and turned into cents', () => {
	const form = {
		...emptyElsewhere(15000),
		choice: 'airbnb' as const,
		airbnbUrl: 'airbnb.com/rooms/9',
		airbnbCleaning: '$80',
		calendarUrl: 'https://www.airbnb.com/calendar/ical/9.ics?s=abc'
	};
	assert.deepEqual(checkElsewhere(form), {
		ok: true,
		calendarUrl: 'https://www.airbnb.com/calendar/ical/9.ics?s=abc',
		airbnb: {
			url: 'https://www.airbnb.com/rooms/9',
			nightlyCents: 15000,
			cleaningCents: 8000,
			guestFeeBps: AIRBNB_GUEST_FEE_BPS
		}
	});
	const hostOnlyFee = checkElsewhere({ ...form, airbnbChargesGuests: false, airbnbCleaning: '' });
	assert.equal(hostOnlyFee.ok && hostOnlyFee.airbnb?.guestFeeBps, 0);
	assert.equal(hostOnlyFee.ok && hostOnlyFee.airbnb?.cleaningCents, 0);
});

void test('bad Airbnb details say what to fix', () => {
	const result = checkElsewhere({
		...emptyElsewhere(0),
		choice: 'airbnb',
		airbnbUrl: 'vrbo.com/1',
		calendarUrl: 'ftp://x'
	});
	assert.equal(result.ok, false);
	if (result.ok) return;
	assert.ok(result.problems.airbnbUrl);
	assert.ok(result.problems.airbnbNightly);
	assert.ok(result.problems.calendarUrl);
});

void test('saved Airbnb details fill the form back in', () => {
	const form = elsewhereFrom(
		{
			url: 'https://www.airbnb.com/rooms/9',
			nightlyCents: 21050,
			cleaningCents: 0,
			guestFeeBps: 0
		},
		15000
	);
	assert.equal(form.choice, 'airbnb');
	assert.equal(form.airbnbNightly, '210.5');
	assert.equal(form.airbnbCleaning, '');
	assert.equal(form.airbnbChargesGuests, false);
});
