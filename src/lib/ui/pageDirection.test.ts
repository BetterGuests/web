import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageDirection } from './pageDirection.ts';

void test('history delta wins over the path shape', () => {
	assert.equal(pageDirection({ from: '/', to: '/stays/1', delta: -1 }), 'back');
	assert.equal(pageDirection({ from: '/stays/1', to: '/', delta: 1 }), 'forward');
});

void test('tabs swipe in the order they sit in the bottom bar', () => {
	assert.equal(pageDirection({ from: '/trips', to: '/messages' }), 'forward');
	assert.equal(pageDirection({ from: '/account', to: '/messages' }), 'back');
});

void test('going up to a parent page or home goes back', () => {
	assert.equal(pageDirection({ from: '/messages/7', to: '/messages' }), 'back');
	assert.equal(pageDirection({ from: '/stays/1', to: '/' }), 'back');
});

void test('opening a deeper page goes forward', () => {
	assert.equal(pageDirection({ from: '/', to: '/stays/1' }), 'forward');
	assert.equal(pageDirection({ from: '/messages', to: '/messages/7' }), 'forward');
});

void test('a shared path prefix is not a parent', () => {
	assert.equal(pageDirection({ from: '/trips-archive', to: '/trips' }), 'forward');
});
