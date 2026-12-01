<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { loadReservationScreen, type ReservationData } from '#lib/api/reservationScreen.ts';
	import Modal from '#lib/components/Modal.svelte';
	import ReservationDetail from '#lib/components/ReservationDetail.svelte';

	const PHONE_QUERY = '(max-width: 720px)';
	const RESERVATION_ROUTE = '/hosting/reservations/[bookingId]';

	let open = $state(false);
	let title = $state('Reservation');
	let data = $state.raw<ReservationData | null>(null);

	const active = $derived(page.state.reservation);

	$effect.pre(() => {
		const bookingId = active;
		untrack(() => {
			if (bookingId) data = { bookingId, screen: loadReservationScreen(bookingId) };
			open = Boolean(bookingId);
		});
	});

	beforeNavigate((navigation) => {
		const bookingId = navigation.to?.params?.bookingId;
		if (navigation.type !== 'link' || navigation.to?.route.id !== RESERVATION_ROUTE) return;
		if (page.route.id === RESERVATION_ROUTE || !bookingId) return;
		if (!matchMedia(PHONE_QUERY).matches) return;
		navigation.cancel();
		title = 'Reservation';
		setTimeout(() => {
			show(bookingId);
		});
	});

	function show(bookingId: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(page.url.href, {
			state: { ...page.state, reservation: bookingId },
			shallow: true
		});
	}

	async function reload() {
		if (!data) return;
		const { bookingId } = data;
		const screen = loadReservationScreen(bookingId);
		data = { bookingId, screen };
		await screen;
	}

	function showTitle(next: string) {
		title = next;
	}

	function closed() {
		if (page.state.reservation) window.history.back();
	}
</script>

<Modal bind:open {title} grab onclose={closed}>
	{#if data}
		{#key data.bookingId}
			<ReservationDetail {data} sheet onreload={reload} ontitle={showTitle} />
		{/key}
	{/if}
</Modal>
