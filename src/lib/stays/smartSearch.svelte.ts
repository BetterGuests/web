import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { SvelteURLSearchParams } from 'svelte/reactivity';
import { interpretSearch } from '#lib/api/searchAssist.ts';
import { failureOf } from '#lib/api/api.ts';
import { shareInterest } from '#lib/api/emailPreferences.ts';
import { recordSearch } from '#lib/stays/recentSearches.ts';
import { resultParams, unmatchedNotice } from '#lib/stays/smartSearch.ts';
import { describesTrip } from '#lib/stays/smartSearchFlag.svelte.ts';
import { guestsFromText, whenFromText } from '#lib/stays/searchText.ts';
import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
import type { Search } from '#lib/stays/types.ts';

const SWITCHED_OFF: readonly number[] = [401, 404];
const NOT_UNDERSTOOD = 422;

export const smartSearch = $state({ busy: false });

function localDate(date: Date): string {
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function showResults(search: Search, params: SvelteURLSearchParams): Promise<void> {
	const where = params.get('where') ?? '';
	const dates = params.get('dates') ?? '';
	search.state.where = where;
	Object.assign(search.state, whenFromText(dates, new Date()), {
		guests: guestsFromText(params.get('guests') ?? '')
	});
	search.closePanel();
	await goto(resolve(`/map?${params.toString()}`));
}

async function describeSearch(search: Search, text: string): Promise<void> {
	smartSearch.busy = true;
	try {
		const found = await interpretSearch(text, localDate(new Date()));
		const params = new SvelteURLSearchParams(resultParams(found));
		await showResults(search, params);
		recordSearch({ where: found.place, when: params.get('dates') ?? '' });
		void shareInterest({ place: found.place });
		const notice = unmatchedNotice(found.unmatched);
		if (notice) showToast(notice, { tone: 'info' });
	} catch (failure) {
		const { status } = failureOf(failure);
		if (SWITCHED_OFF.includes(status)) {
			await showResults(search, new SvelteURLSearchParams({ where: text }));
			return;
		}
		const readable = status === NOT_UNDERSTOOD && failure instanceof Error;
		showToast(readable ? failure.message : toastMessage(failure));
	} finally {
		smartSearch.busy = false;
	}
}

export function takeDescribedSearch(event: SubmitEvent, search: Search): boolean {
	const text = search.state.where.trim();
	if (!describesTrip(text)) return false;
	event.preventDefault();
	if (!smartSearch.busy) void describeSearch(search, text);
	return true;
}
