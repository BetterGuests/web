import { loadReservationScreen } from '#lib/api/reservationScreen.ts';
import type { PageLoad } from './$types';

export const ssr = false;

export const load: PageLoad = ({ params, fetch }) => ({
	bookingId: params.bookingId,
	screen: loadReservationScreen(params.bookingId, fetch)
});
