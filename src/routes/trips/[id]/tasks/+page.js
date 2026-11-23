import { getCashbackTrip } from '#lib/cashback.js';

export const ssr = false;

/** @type {import('./$types').PageLoad} */
export async function load({ params, fetch }) {
	try {
		return { id: params.id, trip: await getCashbackTrip(params.id, { fetch }), error: null };
	} catch (error) {
		const { status, message } = /** @type {{ status?: number, message?: string }} */ (error);
		return { id: params.id, trip: null, error: { status: status ?? 0, message: message ?? '' } };
	}
}
