import { failureOf } from '#lib/api/api.ts';
import { listPhotoCopies } from '#lib/api/pms.ts';
import { isCopying, type PhotoCopy } from './photoCopies.ts';

const CHECK_EVERY_MS = 2000;
const FINAL_STATUSES = [401, 403, 404];

export const photoCopying = $state<{ copies: PhotoCopy[] }>({ copies: [] });

export function followPhotoCopying(): () => void {
	let stopped = false;
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function check() {
		let again: boolean;
		try {
			const copies = await listPhotoCopies();
			if (stopped) return;
			photoCopying.copies = copies;
			again = isCopying(copies);
		} catch (error) {
			again = !FINAL_STATUSES.includes(failureOf(error).status);
			if (!again) photoCopying.copies = [];
		}
		if (again && !stopped) timer = setTimeout(() => void check(), CHECK_EVERY_MS);
	}

	void check();
	return () => {
		stopped = true;
		clearTimeout(timer);
	};
}
