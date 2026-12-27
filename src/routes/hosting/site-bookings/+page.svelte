<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { failureOf } from '#lib/api/api.ts';
	import { formatMoney, formatRange } from '#lib/api/bookings.ts';
	import { answerSiteBooking, disputeSiteBooking, getSiteBookings } from '#lib/api/siteBookings.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import ProofList from '#lib/components/ProofList.svelte';
	import RetryCard from '#lib/components/RetryCard.svelte';
	import {
		feeLine,
		MAX_DISPUTE_REASON,
		numberLines,
		priceLines,
		proofLines,
		question,
		type SiteBooking,
		type SiteBookings
	} from '#lib/stays/siteBookings.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const UNAUTHORIZED = 401;
	const JOIN_PATH = '/onboarding/step-1-join';

	let found = $state<SiteBookings>();
	let loading = $state(true);
	let busyId = $state('');
	let disputing = $state<SiteBooking>();
	let writing = $state(false);
	let reason = $state('');

	const asked = $derived(found?.bookings.filter(({ status }) => status === 'asked') ?? []);
	const settled = $derived(found?.bookings.filter(({ status }) => status !== 'asked') ?? []);
	const nothing = $derived(found && !found.bookings.length && !found.sent.length);
	const guests = $derived(
		found?.guestsSent === 1
			? '1 guest opened your booking page from Better Guests.'
			: `${found?.guestsSent ?? 0} guests opened your booking page from Better Guests.`
	);

	const dollars = (cents: number) => formatMoney(cents, 'usd');
	const money = (cents: number | undefined) => (cents === undefined ? undefined : dollars(cents));

	async function load() {
		loading = true;
		try {
			found = await getSiteBookings();
		} catch (error) {
			found = undefined;
			if (failureOf(error).status === UNAUTHORIZED) {
				await goto(resolve(JOIN_PATH as '/'), { replace: true });
			}
		} finally {
			loading = false;
		}
	}

	async function change(id: string, send: () => Promise<void>): Promise<boolean> {
		if (busyId) return false;
		busyId = id;
		try {
			await send();
			await load();
			return true;
		} catch (error) {
			showToast(toastMessage(error));
			return false;
		} finally {
			busyId = '';
		}
	}

	async function sendDispute(event: SubmitEvent) {
		event.preventDefault();
		const booking = disputing;
		const why = reason.trim();
		if (!booking || !why) return;
		if (await change(booking.id, () => disputeSiteBooking(booking.id, why))) writing = false;
	}

	onMount(() => {
		void load();
	});
</script>

{#snippet stay(booking: { listingTitle: string; startsOn: string; endsOn: string })}
	<div>
		<h3>{booking.listingTitle}</h3>
		<p>{formatRange(booking.startsOn, booking.endsOn)}</p>
	</div>
{/snippet}

<PageShell title="Bookings we sent you" narrow onrefresh={load}>
	{#if found}
		{#if nothing}
			<ProfileEmpty
				image="/icons/desk-bell.webp"
				title="No bookings yet"
				message="When a guest we send you books, you will see it here."
			/>
		{:else}
			<p class="lede">
				{#if found.guestsSent > 0}{guests}{/if} When a guest we sent you books, we charge 10% of the stay
				price. The cleaning fee is not counted.
			</p>
		{/if}
		{#if asked.length}
			<section aria-labelledby="asked-heading">
				<h2 id="asked-heading">Is this booking from us?</h2>
				<ul>
					{#each asked as booking (booking.id)}
						<li class="card">
							{@render stay(booking)}
							<p>{question(booking)}</p>
							<ProofList lines={[...priceLines(booking, dollars), ...proofLines(booking)]} />
							<p>
								If it is the same guest, our fee is {money(booking.feeCents) ??
									'10% of the stay price, without cleaning'}. We charge nothing until you answer.
							</p>
							<div class="actions">
								<Button
									size="md"
									fullWidth
									loading={busyId === booking.id}
									disabled={busyId !== ''}
									onclick={() => change(booking.id, () => answerSiteBooking(booking.id, true))}
								>
									Yes, same guest
								</Button>
								<Button
									variant="secondary"
									size="md"
									fullWidth
									disabled={busyId !== ''}
									onclick={() => change(booking.id, () => answerSiteBooking(booking.id, false))}
								>
									No
								</Button>
							</div>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if settled.length}
			<section aria-labelledby="site-heading">
				<h2 id="site-heading">Booked on your site</h2>
				<ul>
					{#each settled as booking (booking.id)}
						<li class="card">
							{@render stay(booking)}
							<ProofList
								lines={[
									{ label: 'Our fee', value: feeLine(booking, money(booking.feeCents)) },
									...priceLines(booking, dollars),
									...proofLines(booking)
								]}
							/>
							{#if booking.status === 'booked' && !booking.dispute}
								<Button
									variant="ghost"
									size="md"
									fullWidth
									onclick={() => {
										disputing = booking;
										reason = '';
										writing = true;
									}}
								>
									You did not send this guest
								</Button>
							{:else if booking.dispute === 'kept'}
								<p>We checked this and kept the fee.</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		{#if found.sent.length}
			<section aria-labelledby="sent-heading">
				<h2 id="sent-heading">Booked on Better Guests</h2>
				<ul>
					{#each found.sent as booking (booking.id)}
						<li class="card">
							{@render stay(booking)}
							<ProofList
								lines={[
									{ label: 'Our booking code', value: booking.code },
									...numberLines(booking),
									...(booking.feeStatus
										? [
												{
													label: 'Our fee',
													value: feeLine(
														{ status: 'booked', feeStatus: booking.feeStatus },
														money(booking.feeCents)
													)
												}
											]
										: []),
									...(booking.status === 'cancelled'
										? [{ label: 'Status', value: 'Cancelled' }]
										: [])
								]}
							/>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{:else if loading}
		<div class="card" role="status" aria-busy="true" aria-label="Loading your bookings">
			<Skeleton width="55%" height="24px" radius="6px" />
			<Skeleton width="80%" height="22px" radius="6px" />
			<Skeleton height="120px" radius="16px" />
		</div>
	{:else}
		<RetryCard message="We could not load your bookings." busy={false} onretry={load} />
	{/if}
</PageShell>

<Modal bind:open={writing} narrow title="Not a guest we sent?">
	<form onsubmit={sendDispute}>
		<label>
			<span>Tell us why</span>
			<textarea bind:value={reason} rows="4" maxlength={MAX_DISPUTE_REASON} required></textarea>
		</label>
		<p>Our team will check. If you are right, we give the fee back.</p>
		<Button type="submit" fullWidth loading={busyId !== ''} disabled={!reason.trim()}>Send</Button>
	</form>
</Modal>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 20px;
		border: 1px solid var(--bg-hairline);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin-top: 32px;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	h2,
	h3 {
		margin: 0;
		font-size: 20px;
		font-weight: 600;
		line-height: 1.2;
	}
	h3 {
		font-size: 16px;
		line-height: 1.3;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.actions {
		display: flex;
		gap: 8px;
	}
	form,
	label {
		display: flex;
		flex-direction: column;
		gap: 16px;
		text-align: left;
	}
	label {
		gap: 8px;
		font-size: 15px;
		font-weight: 600;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
		font-weight: 400;
		line-height: 1.4;
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
</style>
