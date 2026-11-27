<script lang="ts">
	import { onMount } from 'svelte';
	import { cancelWarning, hasStarted, type SuspendedBooking } from '#lib/admin/bans.ts';
	import { cancelSuspendedBooking, liftBan, listBans, type AccountBan } from '#lib/api/bans.ts';
	import { formatMoney, formatRange } from '#lib/api/bookings.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { localDay } from '#lib/stays/hostDashboard.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Pending {
		title: string;
		message: string;
		label: string;
		done: string;
		run: () => Promise<void>;
	}

	const today = localDay(new Date());

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let bans = $state<AccountBan[]>([]);
	let pending = $state<Pending | null>(null);
	let confirmOpen = $state(false);
	let busy = $state(false);

	async function load() {
		phase = 'loading';
		try {
			bans = await listBans();
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	function ask(next: Pending) {
		pending = next;
		confirmOpen = true;
	}

	function askToLift(ban: AccountBan) {
		ask({
			title: `Lift the ban on ${ban.name}?`,
			message:
				'They can sign in again, listings paused by the ban reopen and held payouts resume. Cancelled bookings stay cancelled.',
			label: 'Lift ban',
			done: 'Ban lifted.',
			run: () => liftBan(ban.id)
		});
	}

	function askToCancel(booking: SuspendedBooking) {
		ask({
			title: 'Cancel this booking?',
			message: cancelWarning(booking, formatMoney(booking.paidCents, 'usd')),
			label: 'Cancel booking',
			done: 'Booking cancelled.',
			run: () => cancelSuspendedBooking(booking.id)
		});
	}

	async function confirm() {
		const action = pending;
		if (!action || busy) return;
		busy = true;
		try {
			await action.run();
			confirmOpen = false;
			showToast(action.done, { tone: 'info' });
			bans = await listBans();
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busy = false;
		}
	}

	function bannedOn(value: string): string {
		return new Date(value).toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Banned accounts" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div class="bg-state-fill ban-loading" aria-busy="true" aria-label="Loading bans">
			<Skeleton width="60%" height="22px" radius="6px" />
			<Skeleton width="90%" height="14px" radius="6px" />
			<Skeleton width="160px" height="44px" radius="var(--bg-radius-pill)" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the bans"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if bans.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title="Nobody is banned"
			message="Ban someone from a safety report or from the Listings tab."
		/>
	{:else}
		<ul class="row">
			{#each bans as ban (ban.id)}
				<li class="card">
					<h2>{ban.name}</h2>
					<p class="meta">Banned {bannedOn(ban.bannedAt)}</p>
					<p class="words">{ban.reason}</p>
					<h3>Upcoming bookings</h3>
					{#if ban.bookings.length === 0}
						<p class="meta">None.</p>
					{:else}
						<ul class="bookings">
							{#each ban.bookings as booking (booking.id)}
								<li>
									<span class="stay">
										<strong>{booking.listingTitle}</strong>
										<span class="meta">
											{formatRange(booking.startsOn, booking.endsOn)} · as {booking.bannedIsHost
												? 'host'
												: 'guest'} · {booking.paidCents > 0
												? `paid ${formatMoney(booking.paidCents, 'usd')}`
												: 'not charged'}
										</span>
									</span>
									{#if hasStarted(booking, today)}
										<span class="meta">Under way</span>
									{:else}
										<Button
											size="sm"
											variant="danger"
											onclick={() => {
												askToCancel(booking);
											}}
										>
											Cancel
										</Button>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
					<div class="foot">
						<Button
							size="md"
							variant="secondary"
							onclick={() => {
								askToLift(ban);
							}}>Lift ban</Button
						>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</DashboardPage>

<ConfirmDelete
	bind:open={confirmOpen}
	title={pending?.title ?? ''}
	message={pending?.message ?? ''}
	confirmLabel={pending?.label ?? 'Confirm'}
	busyLabel="Working…"
	{busy}
	onconfirm={confirm}
/>

<style>
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(420px, 88vw);
		gap: 14px;
		margin: 0;
		padding: 4px 2px 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	.row::-webkit-scrollbar {
		display: none;
	}
	.card,
	.ban-loading {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	.card {
		scroll-snap-align: start;
	}
	.ban-loading {
		max-width: 600px;
	}
	h2,
	h3 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	h3 {
		font-size: 15px;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	.words {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	.bookings {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.bookings li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	.stay {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		font-size: 15px;
	}
	.foot {
		margin-top: auto;
	}
</style>
