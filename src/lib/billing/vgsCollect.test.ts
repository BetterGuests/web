import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVaultCard, vaultCardId, type CollectForm } from './vgsCollect.ts';

void test('a created card gives its id', () => {
	assert.equal(vaultCardId(201, { data: { id: 'CRD123' } }), 'CRD123');
});

void test('a rejected card gives no id even if the body carries one', () => {
	assert.equal(vaultCardId(422, { data: { id: 'CRD123' } }), '');
});

void test('a rejected card asks the guest to check their details', async () => {
	const form = {
		createCard: (_request: unknown, onSuccess: (status: number, card: unknown) => void) => {
			onSuccess(400, null);
		}
	} as unknown as CollectForm;

	await assert.rejects(createVaultCard(form, 'token'), /Check your card details/);
});
