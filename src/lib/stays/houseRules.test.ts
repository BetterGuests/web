import assert from 'node:assert/strict';
import test from 'node:test';
import {
	CHECK_IN_WINDOW,
	CHECK_OUT_WINDOW,
	QUIET_HOURS_RULE,
	draftRules,
	draftedRules,
	hostRules,
	timesWithin,
	unlistedRules,
	type RuleOption
} from './houseRules.ts';

const options: RuleOption[] = [
	{
		key: 'quiet_hours',
		label: 'Quiet hours',
		template: 'Quiet hours: {0} to {1}',
		choices: [
			['10:00 PM', '11:00 PM'],
			['7:00 AM', '8:00 AM']
		],
		defaults: ['10:00 PM', '8:00 AM']
	},
	{ key: 'pets', label: 'Allow pets', template: 'Pets allowed', choices: [], defaults: [] }
];

void test('a listing whose host never edited rules shows quiet hours', () => {
	assert.deepEqual(hostRules([], false), [QUIET_HOURS_RULE]);
});

void test('a host who removed every rule gets none back', () => {
	assert.deepEqual(hostRules([], true), []);
});

void test('saved rules reopen with the same times and switches', () => {
	const drafts = draftRules(options, ['Quiet hours: 11:00 PM to 7:00 AM']);

	assert.deepEqual(
		drafts.map((draft) => [draft.on, draft.values]),
		[
			[true, ['11:00 PM', '7:00 AM']],
			[false, []]
		]
	);
	assert.deepEqual(draftedRules(drafts), ['Quiet hours: 11:00 PM to 7:00 AM']);
});

void test('a rule switched on for the first time uses the default times', () => {
	const drafts = draftRules(options, []);
	for (const draft of drafts) draft.on = true;

	assert.deepEqual(draftedRules(drafts), [QUIET_HOURS_RULE, 'Pets allowed']);
});

void test('rules typed before the list existed are reported and not saved again', () => {
	const rules = ['Mop every floor', 'Pets allowed'];

	assert.deepEqual(unlistedRules(options, rules), ['Mop every floor']);
	assert.deepEqual(draftedRules(draftRules(options, rules)), ['Pets allowed']);
});

void test('check-in and checkout times stay inside their windows', () => {
	assert.deepEqual(timesWithin(CHECK_OUT_WINDOW, '11:00'), [
		'10:00',
		'10:30',
		'11:00',
		'11:30',
		'12:00'
	]);
	assert.equal(timesWithin(CHECK_IN_WINDOW, '20:00').includes('20:00'), false);
});

void test('a saved time between the half hours stays selectable', () => {
	assert.deepEqual(timesWithin(CHECK_OUT_WINDOW, '10:15').slice(0, 3), ['10:00', '10:15', '10:30']);
});
