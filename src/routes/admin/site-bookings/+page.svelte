<script lang="ts">
	import { onMount } from 'svelte';
	import { formatMoney, formatRange } from '#lib/api/bookings.ts';
	import { getTeamBookings, setCleaningFee, settleFeeDispute } from '#lib/api/siteBookings.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ProofList from '#lib/components/ProofList.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import {
		numberLines,
		priceLines,
		proofLines,
		toCleaningCents,
		type FeeDispute,
		type UnclearBooking
	} from '#lib/stays/siteBookings.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let disputes = $state<FeeDispute[]>([]);
	let unclear = $state<UnclearBooking[]>([]);
	let typed = $state<Record<string, string>>({});
	let busyId = $state('');

	const dollars = (cents: number) => formatMoney(cents, 'usd');
	const money = (cents: number | undefined) => (cents === undefined ? 'Not known' : dollars(cents));

	async function load() {
		phase = 'loading';
		try {
			const found = await getTeamBookings();
			disputes = [...found.disputes];
			unclear = [...found.withoutCleaning];
			phase = 'ready';
		} catch {
			phase = 'error';
		}
	}

	async function settle(dispute: FeeDispute, refund: boolean) {
		if (busyId) return;
		busyId = dispute.id;
		try {
			await settleFeeDispute(dispute.id, refund);
			disputes = disputes.filter(({ id }) => id !== dispute.id);
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = '';
		}
	}

	async function addCleaning(event: SubmitEvent, booking: UnclearBooking) {
		event.preventDefault();
		if (busyId) return;
		const cents = toCleaningCents(typed[booking.id] ?? '', booking.totalCents);
		if (cents === undefined) {
			showToast('Enter a cleaning fee that is less than the guest paid. Use 0 if there was none.');
			return;
		}
		busyId = booking.id;
		try {
			await setCleaningFee(booking.id, cents);
			unclear = unclear.filter(({ id }) => id !== booking.id);
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = '';
		}
	}

	onMount(() => {
		void load();
	});
</script>

<DashboardPage title="Fee disputes" area="Admin" tabs={ADMIN_TABS}>
	{#if phase === 'loading'}
		<div aria-busy="true" aria-label="Loading disputes">
			<Skeleton height="220px" radius="var(--bg-radius-card)" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/scales.webp"
			title="We could not load the disputes"
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if disputes.length === 0 && unclear.length === 0}
		<ProfileEmpty image="/icons/scales.webp" title="No fee disputes" />
	{:else}
		{#if unclear.length}
			<section aria-labelledby="cleaning-heading">
				<h2 id="cleaning-heading">Cleaning fee needed</h2>
				<p>We could not see the cleaning fee on these bookings, so we have not charged the host.</p>
				<ul>
					{#each unclear as booking (booking.id)}
						<li>
							<div>
								<strong>{booking.listingTitle}</strong>
								<p>{formatRange(booking.startsOn, booking.endsOn)}</p>
							</div>
							<ProofList lines={[...priceLines(booking, dollars), ...numberLines(booking)]} />
							{#if booking.own}
								<p>This is your place, so another admin must add it.</p>
							{:else}
								<form onsubmit={(event) => addCleaning(event, booking)}>
									<label>
										<span>Cleaning fee in dollars</span>
										<input
											type="text"
											inputmode="decimal"
											placeholder="0"
											autocomplete="off"
											required
											bind:value={typed[booking.id]}
										/>
									</label>
									<Button
										type="submit"
										variant="secondary"
										size="sm"
										loading={busyId === booking.id}
										disabled={busyId !== ''}>Save and charge the 10%</Button
									>
								</form>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if disputes.length}
			<section aria-labelledby="disputes-heading">
				<h2 id="disputes-heading">Disputes</h2>
				<p>These hosts say a booking on their own site did not come from us.</p>
				<ul>
					{#each disputes as dispute (dispute.id)}
						<li>
							<div>
								<strong>{dispute.listingTitle}</strong>
								<p>{formatRange(dispute.startsOn, dispute.endsOn)}</p>
							</div>
							<blockquote>{dispute.reason}</blockquote>
							<ProofList
								lines={[
									{ label: 'Our fee', value: money(dispute.feeCents) },
									...priceLines(dispute, dollars),
									...proofLines(dispute)
								]}
							/>
							{#if dispute.own}
								<p>This is your place, so another admin must decide.</p>
							{:else}
								<div class="actions">
									<Button
										variant="secondary"
										size="sm"
										loading={busyId === dispute.id}
										disabled={busyId !== ''}
										onclick={() => settle(dispute, true)}>Give the fee back</Button
									>
									<Button
										variant="secondary"
										size="sm"
										disabled={busyId !== ''}
										onclick={() => settle(dispute, false)}>Keep the fee</Button
									>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</DashboardPage>

<style>
	p {
		margin: 0;
		color: var(--bg-ink-2);
	}
	section + section {
		margin-top: 40px;
	}
	h2 {
		margin: 0 0 8px;
		font-size: 20px;
		font-weight: 600;
		line-height: 1.2;
	}
	form,
	label {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	form {
		align-items: flex-start;
		margin-top: auto;
	}
	label {
		gap: 8px;
		width: 100%;
		font-size: 15px;
		font-weight: 600;
	}
	input {
		box-sizing: border-box;
		width: 100%;
		padding: 12px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		font-weight: 400;
	}
	input:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
		gap: 16px;
		margin: 20px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		gap: 16px;
		min-width: 0;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		overflow-wrap: anywhere;
	}
	blockquote {
		margin: 0;
		padding: 12px 16px;
		border-radius: 12px;
		background: var(--bg-sunken);
		white-space: pre-wrap;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: auto;
	}
</style>
