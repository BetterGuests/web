import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseReviewSummary, summaryLabel, summaryUpdated } from './reviewSummary.ts';

void test('a summary the server held back reads as empty', () => {
	assert.deepEqual(parseReviewSummary({ review_count: 1 }), {
		summary: '',
		reviewCount: 1,
		updatedAt: undefined
	});
});

void test('a missing body reads as no reviews', () => {
	assert.deepEqual(parseReviewSummary(null), { summary: '', reviewCount: 0, updatedAt: undefined });
});

void test('a summary keeps its text, count and update time', () => {
	const raw = {
		summary: ' Clean, but noisy at night. ',
		review_count: 4,
		updated_at: '2026-11-25T12:00:00Z'
	};
	assert.deepEqual(parseReviewSummary(raw), {
		summary: 'Clean, but noisy at night.',
		reviewCount: 4,
		updatedAt: '2026-11-25T12:00:00Z'
	});
});

void test('the label names who wrote the reviews', () => {
	assert.equal(summaryLabel('listing', 5), 'AI summary of 5 guest reviews');
	assert.equal(summaryLabel('guest', 3), 'AI summary of 3 host reviews');
});

void test('the update line shows the day the text last changed', () => {
	assert.equal(summaryUpdated('2026-11-25T12:00:00Z'), 'Updated Nov 25');
	assert.equal(summaryUpdated(undefined), '');
	assert.equal(summaryUpdated('not a date'), '');
});
