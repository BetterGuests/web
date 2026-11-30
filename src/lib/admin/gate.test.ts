import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	adminVerdict,
	isAdminPath,
	isAdminRoute,
	isHiddenFromViewer,
	safeAdminReturn,
	sessionTokenFrom
} from './gate.ts';

const reply = (status: number, body: unknown) => () =>
	Promise.resolve(new Response(JSON.stringify(body), { status }));

const refused = (status: number) => () =>
	Promise.reject(Object.assign(new Error('refused'), { status }));

void test('hides an in-app admin page from anyone the server says is not an admin', async () => {
	assert.equal(await isHiddenFromViewer(() => Promise.resolve(false)), true);
	assert.equal(await isHiddenFromViewer(refused(403)), true);
	assert.equal(await isHiddenFromViewer(() => Promise.resolve(true)), false);
});

void test('an outage or expired session does not turn an admin page into a 404', async () => {
	for (const status of [0, 401, 500])
		assert.equal(await isHiddenFromViewer(refused(status)), false);
});

void test('hides the page from visitors with no session', async () => {
	assert.equal(await adminVerdict(null, reply(200, { admin: true })), 'hidden');
});

void test('lets admins in', async () => {
	assert.equal(await adminVerdict('token', reply(200, { admin: true })), 'admin');
});

void test('hides the page from signed-in people who are not admins', async () => {
	assert.equal(await adminVerdict('token', reply(200, { admin: false })), 'hidden');
	assert.equal(await adminVerdict('token', reply(403, {})), 'hidden');
});

void test('asks the browser to refresh an expired session instead of guessing', async () => {
	assert.equal(await adminVerdict('token', reply(401, {})), 'recheck');
});

void test('hides the page when the server cannot be reached', async () => {
	assert.equal(await adminVerdict('token', () => Promise.reject(new Error('down'))), 'hidden');
});

void test('reads the Clerk session cookie, suffixed or not', () => {
	assert.equal(sessionTokenFrom([{ name: '__session', value: 'a' }]), 'a');
	assert.equal(sessionTokenFrom([{ name: '__session_Xy12', value: 'b' }]), 'b');
	assert.equal(sessionTokenFrom([{ name: '__client_uat', value: '1' }]), null);
});

void test('covers the admin area and nothing that only looks like it', () => {
	assert.equal(isAdminPath('/admin'), true);
	assert.equal(isAdminPath('/admin/listings/__data.json'), true);
	assert.equal(isAdminPath('/administrator'), false);
	assert.equal(isAdminPath('/stays/admin'), false);
});

void test('only sends people back into the admin area after a session check', () => {
	assert.equal(safeAdminReturn('/admin/listings?x=1'), '/admin/listings?x=1');
	assert.equal(safeAdminReturn('https://evil.example/admin'), '/admin');
	assert.equal(safeAdminReturn('//evil.example/admin'), '/admin');
	assert.equal(safeAdminReturn('/trips'), '/admin');
	assert.equal(safeAdminReturn(null), '/admin');
});

void test('treats encoded admin paths as admin paths', () => {
	assert.equal(isAdminPath('/%61dmin'), true);
	assert.equal(isAdminPath('/%61dmin/property-proofs'), true);
	assert.equal(isAdminPath('/%61%64%6d%69%6e/bans/__data.json'), true);
	assert.equal(isAdminPath('/%E0%A4%A'), false);
});

void test('recognises admin routes by their route id', () => {
	assert.equal(isAdminRoute('/admin'), true);
	assert.equal(isAdminRoute('/admin/property-proofs'), true);
	assert.equal(isAdminRoute('/administrator'), false);
	assert.equal(isAdminRoute(null), false);
});
