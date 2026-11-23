import { getHostBooking } from '#lib/cashback.js';

export const ssr = false;

/** @type {import('./$types').PageLoad} */
export async function load({ params, fetch }) {
	try {
		return {
			bookingId: params.bookingId,
			trip: await getHostBooking(params.bookingId, { fetch }),
			error: null
		};
	} catch (error) {
		const { status, message } = /** @type {{ status?: number, message?: string }} */ (error);
		return {
			bookingId: params.bookingId,
			trip: null,
			error: { status: status ?? 0, message: message ?? '' }
		};
	}
}
