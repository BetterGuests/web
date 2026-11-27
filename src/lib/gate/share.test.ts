import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHARE_TEXT, emailHref, shareLink, textMessageHref } from './share.ts';

const LINK = 'https://better-guests.com/';

void test('the shared link is the site root, never the page the sharer is on', () => {
	assert.equal(shareLink('https://better-guests.com'), LINK);
});

void test('a text message carries the pitch and the link', () => {
	const href = textMessageHref(LINK);
	assert.ok(href.startsWith('sms:?&body='));
	assert.equal(decodeURIComponent(href.slice('sms:?&body='.length)), `${SHARE_TEXT} ${LINK}`);
});

void test('an email encodes the body so the link survives', () => {
	const query = new URLSearchParams(emailHref(LINK).slice('mailto:?'.length));
	assert.equal(query.get('body'), `${SHARE_TEXT}\n\n${LINK}`);
});
