import { getPendingSubmissions } from '#lib/cashback.js';

export const ssr = false;

/** @type {import('./$types').PageLoad} */
export async function load({ fetch }) {
	try {
		return { items: await getPendingSubmissions({ fetch }), error: null };
	} catch (error) {
		const { status, message } = /** @type {{ status?: number, message?: string }} */ (error);
		return { items: [], error: { status: status ?? 0, message: message ?? '' } };
	}
}
