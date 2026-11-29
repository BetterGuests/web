import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, arrivalNote, hostTimeline, timelineDays } from './timeline.ts';
import type { BookingStatus } from '#lib/api/bookings.ts';

const TODAY = '2026-11-28';

const stay = (
	id: string,
	startsOn: string,
	endsOn: string,
	status: BookingStatus = 'confirmed',
	listingId = 'cabin'
) => ({ id, listingId, listingTitle: `${listingId} title`, status, startsOn, endsOn });

const place = (id: string, published = true) => ({ id, title: id, city: 'Knoxville', published });

function firstRow(...[listings, bookings, today]: Parameters<typeof hostTimeline>) {
	const [row] = hostTimeline(listings, bookings, today).rows;
	assert.ok(row);
	return row;
}

function firstBar(...board: Parameters<typeof hostTimeline>) {
	const bar = firstRow(...board).bars.at(0);
	assert.ok(bar);
	return bar;
}

void test('starts the window the day before today and covers at least four weeks', () => {
	const timeline = hostTimeline([place('cabin')], [], TODAY);
	assert.equal(timeline.firstDay, '2026-11-27');
	assert.equal(timeline.dayCount, 28);
});

void test('stretches the window to show the last booked checkout', () => {
	const timeline = hostTimeline([place('cabin')], [stay('a', '2027-02-01', '2027-02-04')], TODAY);
	assert.equal(addDays(timeline.firstDay, timeline.dayCount - 1), '2027-02-04');
});

void test('stops the window at one year', () => {
	const timeline = hostTimeline([place('cabin')], [stay('a', '2029-01-01', '2029-01-04')], TODAY);
	assert.equal(timeline.dayCount, 366);
	assert.deepEqual(
		timeline.rows.flatMap((row) => row.bars),
		[]
	);
});

void test('draws a stay from the middle of check-in day to the middle of checkout day', () => {
	const bar = firstBar([place('cabin')], [stay('a', TODAY, '2026-11-30')], TODAY);
	assert.equal(bar.from, 1.5);
	assert.equal(bar.to, 3.5);
	assert.equal(bar.lane, 0);
});

void test('clips a stay that began before the window', () => {
	const bar = firstBar([place('cabin')], [stay('a', '2026-11-20', TODAY)], TODAY);
	assert.equal(bar.from, 0);
	assert.equal(bar.to, 1.5);
});

void test('leaves out cancelled, declined and finished stays', () => {
	const timeline = hostTimeline(
		[place('cabin')],
		[
			stay('a', TODAY, '2026-11-30', 'cancelled'),
			stay('b', TODAY, '2026-11-30', 'declined'),
			stay('c', '2026-11-20', '2026-11-26', 'completed')
		],
		TODAY
	);
	assert.deepEqual(
		timeline.rows.flatMap((row) => row.bars),
		[]
	);
});

void test('keeps a same-day turnover on one lane', () => {
	const row = firstRow(
		[place('cabin')],
		[stay('a', '2026-11-28', '2026-11-30'), stay('b', '2026-11-30', '2026-12-02')],
		TODAY
	);
	assert.equal(row.lanes, 1);
	assert.deepEqual(
		row.bars.map((bar) => bar.lane),
		[0, 0]
	);
});

void test('stacks overlapping requests on separate lanes', () => {
	const row = firstRow(
		[place('cabin')],
		[
			stay('a', '2026-12-01', '2026-12-04', 'requested'),
			stay('b', '2026-12-02', '2026-12-05', 'requested')
		],
		TODAY
	);
	assert.equal(row.lanes, 2);
	assert.deepEqual(
		row.bars.map((bar) => bar.lane),
		[0, 1]
	);
});

void test('lists the listing with the next arrival first and quiet listings last', () => {
	const timeline = hostTimeline(
		[place('quiet'), place('later'), place('soon')],
		[
			stay('a', '2026-12-10', '2026-12-12', 'confirmed', 'later'),
			stay('b', '2026-11-29', '2026-12-01', 'confirmed', 'soon')
		],
		TODAY
	);
	assert.deepEqual(
		timeline.rows.map((row) => row.listingId),
		['soon', 'later', 'quiet']
	);
});

void test('hides an unpublished listing unless a guest is booked there', () => {
	const timeline = hostTimeline(
		[place('draft', false), place('paused', false)],
		[stay('a', '2026-12-01', '2026-12-03', 'confirmed', 'paused')],
		TODAY
	);
	assert.deepEqual(
		timeline.rows.map((row) => row.listingId),
		['paused']
	);
});

void test('still shows a booked stay when its listing is missing', () => {
	const timeline = hostTimeline([], [stay('a', TODAY, '2026-11-30')], TODAY);
	assert.equal(timeline.rows[0]?.title, 'cabin title');
});

void test('marks today and the first day of a month', () => {
	const days = timelineDays('2026-11-30', 3, '2026-12-01');
	assert.deepEqual(
		days.map((day) => [day.weekday, day.day, day.month, day.today]),
		[
			['Mon', 30, 'Nov', false],
			['Tue', 1, 'Dec', true],
			['Wed', 2, '', false]
		]
	);
});

void test('says when the guest arrives or leaves', () => {
	const note = (startsOn: string, endsOn: string, status: BookingStatus = 'confirmed') =>
		arrivalNote(stay('a', startsOn, endsOn, status), TODAY);
	assert.equal(note(TODAY, '2026-11-30'), 'Arrives today');
	assert.equal(note('2026-11-29', '2026-12-01'), 'Arrives tomorrow');
	assert.equal(note('2026-12-04', '2026-12-06'), 'Arrives Fri, Dec 4');
	assert.equal(note('2026-11-25', TODAY), 'Leaves today');
	assert.equal(note('2026-11-25', '2026-11-30'), 'Leaves Mon, Nov 30');
	assert.equal(note('2026-11-29', '2026-12-01', 'requested'), 'Waiting for your answer');
	assert.equal(note('2026-11-29', '2026-12-01', 'pending'), 'Waiting for payment');
});
