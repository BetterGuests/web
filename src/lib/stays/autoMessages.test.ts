import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	fillIn,
	hasChanges,
	isComplete,
	quotesEntryCode,
	usesArrivalDetails,
	type FillValues
} from './autoMessages.ts';

const values: FillValues = {
	'{guest_name}': '{entry_code}',
	'{listing_title}': 'Trip House',
	'{check_in_time}': '4:00 PM',
	'{check_out_time}': '11:00 AM',
	'{entry_instructions}': 'Blue box',
	'{entry_code}': '4821',
	'{wifi_name}': '',
	'{wifi_password}': '',
	'{checkout_instructions}': ''
};

void test('lines whose details are all missing are left out of the preview', () => {
	assert.equal(
		fillIn('Hi\n\nWi-Fi: {wifi_name}\nPassword: {wifi_password}\n\nCode: {entry_code}', values),
		'Hi\n\nCode: 4821'
	);
});

void test('a guest name that looks like a fill-in is not filled in again', () => {
	assert.equal(fillIn('Hi {guest_name}', values), 'Hi {entry_code}');
});

void test('arrival fill-ins mark a message as private', () => {
	assert.equal(usesArrivalDetails('Code {entry_code}'), true);
	assert.equal(usesArrivalDetails('Hi {guest_name}'), false);
});

void test('an opened message has no changes until a field differs', () => {
	const draft = {
		name: 'Hello',
		trigger: 'before_check_in',
		body: 'Hi {guest_name}',
		private: false,
		enabled: true
	} as const;
	assert.equal(hasChanges(draft, { ...draft }), false);
	assert.equal(hasChanges(draft, { ...draft, enabled: false }), true);
	assert.equal(isComplete({ ...draft, body: '  \n ' }), false);
});

void test('only a message that quotes the door code counts as a door code message', () => {
	assert.equal(quotesEntryCode('Your code is {entry_code}'), true);
	assert.equal(quotesEntryCode('Wi-Fi {wifi_password}'), false);
});
