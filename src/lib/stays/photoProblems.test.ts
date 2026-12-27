import assert from 'node:assert/strict';
import { test } from 'node:test';
import { photoProblemGroups, photosStillNeeded } from './photoProblems.ts';

const photo = (id: string, screening: 'pending' | 'passed' | 'refused', refusal = '') => ({
	id,
	url: '',
	altText: '',
	screening,
	refusal,
	inReview: screening === 'pending'
});

const lake = {
	id: 'lake',
	title: 'Lake House',
	photos: [
		photo('a', 'pending'),
		photo('b', 'refused', 'the photo shows contact details'),
		photo('c', 'passed')
	]
};
const cabin = {
	id: 'cabin',
	title: 'Cabin',
	photos: [photo('d', 'refused', 'the photo shows contact details'), photo('e', 'refused')]
};

void test('photos are grouped by reason across places, with team checks last', () => {
	const groups = photoProblemGroups([lake, cabin]);
	assert.deepEqual(
		groups.map(({ reason, problems }) => [reason, problems.map((problem) => problem.photo.id)]),
		[
			['The photo shows contact details', ['b', 'd']],
			['We can’t use these', ['e']],
			['Our team is checking these', ['a']]
		]
	);
	assert.equal(groups[0]?.problems[1]?.listingTitle, 'Cabin');
	assert.deepEqual(photoProblemGroups([{ ...lake, photos: [photo('c', 'passed')] }]), []);
});

void test('photos we cannot use do not count towards the minimum', () => {
	assert.equal(photosStillNeeded(lake), 4);
	assert.equal(
		photosStillNeeded({ ...lake, photos: Array.from({ length: 6 }, () => photo('x', 'passed')) }),
		0
	);
});
