import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appStoreUrl, mobilePlatform } from './appLinks.ts';

void test('detects phones and tablets, not desktops', () => {
	assert.equal(mobilePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'), 'ios');
	assert.equal(mobilePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5), 'ios');
	assert.equal(mobilePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0), null);
	assert.equal(mobilePlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9)'), 'android');
	assert.equal(mobilePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), null);
});

void test('links Android to the Play Store listing', () => {
	assert.equal(
		appStoreUrl('android'),
		'https://play.google.com/store/apps/details?id=com.betterguests.app'
	);
});
