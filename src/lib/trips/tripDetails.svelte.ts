import { onMount, untrack } from 'svelte';
import { SvelteDate } from 'svelte/reactivity';
import type { BookingDetail } from '#lib/api/bookings.ts';
import { subscribeRealtime } from '#lib/api/realtime.svelte.ts';
import { getBookingReviews } from '#lib/api/reviews.ts';
import { getStay } from '#lib/api/stays.ts';
import { readTripReviews } from '#lib/trips/reviewRead.ts';
import type { BookingReviews, TripStay } from '#lib/trips/types.ts';

const REFRESH_MS = 60_000;
const CLOCK_TICK_MS = 30_000;

export function useTripDetails(booking: () => BookingDetail, onrefresh: () => void) {
	let stay = $state.raw<TripStay | null>(null);
	let reviews = $state.raw<BookingReviews | null>(null);
	let failed = $state(false);
	let now = $state.raw(Date.now());
	let latest = 0;
	const moment = $derived(new SvelteDate(now));

	async function load() {
		const { id, status } = booking();
		const attempt = ++latest;
		if (status === 'declined' || status === 'cancelled') {
			stay = null;
			reviews = null;
			failed = false;
			return;
		}
		try {
			const found = await getStay(id);
			const known = stay?.bookingId === id ? reviews : null;
			const read = await readTripReviews(found.phase, () => getBookingReviews(id), known);
			if (attempt !== latest) return;
			stay = found;
			reviews = read.reviews;
			failed = read.failed;
		} catch (error) {
			if (attempt !== latest) return;
			console.warn('Could not load the stay details', error);
			failed = status === 'confirmed' || status === 'completed';
		}
	}

	const key = $derived(`${booking().id}:${booking().status}`);

	$effect(() => {
		const [changed] = [key];
		if (changed) untrack(() => void load());
	});

	function refresh() {
		onrefresh();
		void load();
	}

	onMount(() => {
		const timer = setInterval(refresh, REFRESH_MS);
		const clock = setInterval(() => (now = Date.now()), CLOCK_TICK_MS);
		const unsubscribe = subscribeRealtime((frame) => {
			if (['ready', 'booking', 'notification'].includes(frame.type)) refresh();
		});
		return () => {
			clearInterval(timer);
			clearInterval(clock);
			unsubscribe();
		};
	});

	return {
		get stay() {
			return stay?.bookingId === booking().id ? stay : null;
		},
		set stay(next: TripStay | null) {
			stay = next;
		},
		get reviews() {
			return reviews;
		},
		get failed() {
			return failed;
		},
		get now() {
			return moment;
		},
		reload: load
	};
}
