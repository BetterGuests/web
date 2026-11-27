import { api } from '#lib/api/api.ts';
import { readArray, readNumber, readString } from '#lib/api/json.ts';
import { amountCents, amountInput, type Chore, type ChoreGroup } from '#lib/stays/chorePlan.ts';

const chorePath = (listingId: string) => `/api/v1/listings/${encodeURIComponent(listingId)}/chores`;

function parseChore(raw: unknown): Chore {
	return {
		key: readString(raw, 'key'),
		label: readString(raw, 'label'),
		note: readString(raw, 'note'),
		photoKey: readString(raw, 'photo_key'),
		photoUrl: readString(raw, 'photo_url')
	};
}

function parsePlan(raw: unknown): ChoreGroup[] {
	return readArray(raw, 'groups').map((group) => ({
		key: readString(group, 'key'),
		label: readString(group, 'label'),
		amount: amountInput(readNumber(group, 'amount_cents')),
		chores: readArray(group, 'chores').map(parseChore)
	}));
}

export async function fetchChorePlan(listingId: string): Promise<ChoreGroup[]> {
	return parsePlan(await api(chorePath(listingId)));
}

export async function saveChorePlan(
	listingId: string,
	groups: readonly ChoreGroup[]
): Promise<ChoreGroup[]> {
	const body = {
		groups: groups.map((group) => ({
			key: group.key,
			amount_cents: amountCents(group.amount) ?? 0,
			chores: group.chores.map((chore) => ({
				key: chore.key,
				label: chore.label,
				note: chore.note,
				photo_key: chore.photoKey
			}))
		}))
	};
	return parsePlan(await api(chorePath(listingId), { method: 'PUT', body }));
}
