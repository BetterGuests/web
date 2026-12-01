import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeTab } from './activeTab.ts';

const TABS = [
	{ label: 'Overview', href: '/admin' },
	{
		label: 'Manage',
		href: '/admin/user-reports',
		sections: [
			{ label: 'Reports', href: '/admin/user-reports' },
			{ label: 'Bans', href: '/admin/bans' }
		]
	}
];

void test('a section page keeps its group tab selected', () => {
	assert.equal(activeTab(TABS, '/admin/bans')?.label, 'Manage');
});

void test('a tab page selects itself and not a tab whose path prefixes it', () => {
	assert.equal(activeTab(TABS, '/admin')?.label, 'Overview');
});

void test('a page without a tab selects nothing', () => {
	assert.equal(activeTab(TABS, '/admin/stay-reports'), undefined);
});
