<script lang="ts">
	import { page } from '$app/state';
	import type { CashbackBundle, CashbackTrip, TaskStatus } from '#lib/cashback/types.ts';
	import type { CheckoutActions } from '#lib/checkout/types.ts';
	import CheckoutJourney from '#lib/components/CheckoutJourney.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ReviewSteps from '#lib/components/ReviewSteps.svelte';
	import StayOverview from '#lib/components/StayOverview.svelte';
	import type { BookingReviews, StayPhase, TripStay } from '#lib/trips/types.ts';

	const HOUR_MS = 60 * 60 * 1000;
	const FAKE_UPLOAD_MS = 700;
	const SCENES = [
		'trip-locked',
		'trip-open',
		'trip-review',
		'host-trip',
		'journey',
		'journey-locked',
		'host-review'
	] as const;

	const scene = $derived(page.url.searchParams.get('scene') ?? 'journey');
	const now = new Date();

	function fakeStay(
		phase: StayPhase,
		opensInHours: number,
		role: 'guest' | 'host' = 'guest'
	): TripStay {
		const checkOut = new Date(now.getTime() + (opensInHours + 3) * HOUR_MS);
		return {
			bookingId: 'preview',
			listingId: 'preview-listing',
			listingTitle: 'Juniper Cabin',
			role,
			phase,
			startsOn: '2026-11-23',
			endsOn: '2026-11-26',
			checkInAt: new Date(now.getTime() - 3 * 24 * HOUR_MS).toISOString(),
			checkOutAt: checkOut.toISOString(),
			arrivalOpensAt: new Date(now.getTime() - 5 * 24 * HOUR_MS).toISOString(),
			checkOutOpensAt: new Date(checkOut.getTime() - 3 * HOUR_MS).toISOString(),
			timeZone: 'America/Denver',
			checkedInAt: new Date(now.getTime() - 3 * 24 * HOUR_MS).toISOString(),
			canCheckIn: false,
			canCheckOut: opensInHours <= 0,
			arrival: {
				entryInstructions: 'Side gate, then the blue door.',
				entryCode: '4821',
				wifiName: 'Juniper',
				wifiPassword: 'pinecone',
				checkoutInstructions:
					'- Start the dishwasher\n- Used towels in the tub\n- Turn the heat down to 62\n- Keys on the hook by the door'
			}
		};
	}

	const CATALOG: { key: string; label: string; tasks: [string, string, string][] }[] = [
		{
			key: 'kitchen',
			label: 'Kitchen',
			tasks: [
				['run_dishwasher', 'Run the dishwasher', 'Show the loaded racks or the running display.'],
				[
					'empty_fridge',
					'Empty the fridge',
					'Open the fridge door, turn on the kitchen light, and show every shelf.'
				],
				['wipe_counters', 'Wipe the counters', 'Show the kitchen counters, clear and wiped.']
			]
		},
		{
			key: 'beds_towels',
			label: 'Beds & towels',
			tasks: [
				['strip_beds', 'Strip the beds', 'Show a bare mattress and the linens in the hamper.'],
				['towels_in_hamper', 'Towels in the hamper', 'Show the used towels in the hamper.']
			]
		},
		{
			key: 'lock_up',
			label: 'Lock-up',
			tasks: [
				['take_out_trash', 'Take out the trash', 'Show the bag inside the outdoor bin, lid open.'],
				['lights_thermostat', 'Lights off, thermostat 72°', 'Show the thermostat set to 72°.']
			]
		}
	];

	const statuses: Record<string, TaskStatus> = {};

	function fakeCashback(): CashbackTrip {
		const bundles: CashbackBundle[] = CATALOG.map((bundle) => ({
			key: bundle.key,
			label: bundle.label,
			amount: 20,
			status: 'todo',
			tasks: bundle.tasks.map(([key, label, hint]) => ({
				key,
				label,
				hint,
				status: statuses[key] ?? 'todo'
			}))
		}));
		return {
			id: 'preview',
			verified: true,
			canEarn: true,
			bundles,
			earned: 0,
			expected: 0,
			cap: 60,
			photosOpenAt: now.toISOString(),
			photosCloseAt: new Date(now.getTime() + 24 * HOUR_MS).toISOString(),
			settlesAt: new Date(now.getTime() + 72 * HOUR_MS).toISOString()
		};
	}

	const guestReviews: BookingReviews = {
		listingTitle: 'Juniper Cabin',
		role: 'guest',
		subjectName: 'Dana',
		canReview: true,
		windowClosesAt: new Date(now.getTime() + 14 * 24 * HOUR_MS).toISOString()
	};

	const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

	const actions: CheckoutActions = {
		sendPhoto: async (taskKey) => {
			await wait(FAKE_UPLOAD_MS);
			statuses[taskKey] = 'checking';
		},
		reloadCashback: () => Promise.resolve(fakeCashback()),
		checkOut: async () => {
			await wait(FAKE_UPLOAD_MS);
			return { ...fakeStay('checked_out', 0), checkedOutAt: new Date().toISOString() };
		},
		loadReviews: () => Promise.resolve(guestReviews),
		sendReview: () => wait(FAKE_UPLOAD_MS)
	};
</script>

<nav class="scenes" aria-label="Preview scenes">
	{#each SCENES as name (name)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href="?scene={name}" data-sveltekit-reload class:on={scene === name}>{name}</a>
	{/each}
</nav>

{#if scene === 'journey' || scene === 'journey-locked'}
	<CheckoutJourney
		stay={fakeStay('checked_in', scene === 'journey' ? -1 : 2.25)}
		cashback={fakeCashback()}
		{actions}
		tripHref="/stay-preview?scene=trip-open"
		verifyHref="/verify"
	/>
{:else if scene === 'host-review'}
	<PageShell title="Your review" narrow>
		<ReviewSteps
			role="host"
			subjectName="Sam"
			placeName="Juniper Cabin"
			onsend={() => wait(FAKE_UPLOAD_MS)}
		/>
	</PageShell>
{:else}
	<PageShell title="Your stay" heading="Juniper Cabin" narrow>
		{#if scene === 'trip-locked'}
			<StayOverview
				stay={fakeStay('checked_in', 2.25)}
				reviews={null}
				maxBack={60}
				{now}
				busy={false}
				oncheckin={() => undefined}
			/>
		{:else if scene === 'trip-open'}
			<StayOverview
				stay={fakeStay('checked_in', -1)}
				reviews={null}
				maxBack={60}
				{now}
				busy={false}
				oncheckin={() => undefined}
			/>
		{:else if scene === 'trip-review'}
			<StayOverview
				stay={fakeStay('completed', -5)}
				reviews={guestReviews}
				maxBack={0}
				{now}
				busy={false}
				oncheckin={() => undefined}
			/>
		{:else}
			<StayOverview
				stay={fakeStay('completed', -5, 'host')}
				reviews={{ ...guestReviews, role: 'host', subjectName: 'Sam' }}
				maxBack={0}
				{now}
				busy={false}
				oncheckin={() => undefined}
			/>
		{/if}
	</PageShell>
{/if}

<style>
	.scenes {
		position: fixed;
		top: 50%;
		right: 0;
		opacity: 0.5;
		z-index: 10;
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		max-width: 90px;
		padding: 6px;
		border-radius: 12px;
		background: rgba(21, 18, 15, 0.8);
		font-size: 11px;
	}
	.scenes a {
		padding: 2px 6px;
		border-radius: 6px;
		color: #fff;
	}
	.scenes a.on {
		background: #fff;
		color: #000;
	}
</style>
