<script lang="ts">
	import type { PayoutStatus } from '#lib/cashback/payouts.ts';
	import { CONTACT_SUPPORT } from '#lib/content/contacts.ts';
	import type { PayoutActivity } from '#lib/payouts/activity.ts';
	import { bankWords, scheduleWords, sendsAutomatically } from '#lib/payouts/words.ts';

	interface Props {
		payouts: PayoutStatus;
		activity: PayoutActivity | null;
	}

	let { payouts, activity }: Props = $props();

	const schedule = $derived(
		activity?.schedule ?? { interval: '', weeklyDays: [], monthlyDays: [] }
	);
	const steps = $derived([
		{
			title: 'The stay ends',
			detail: 'Photo review stays open for 72 hours after checkout.'
		},
		{
			title: 'We send your payout to Stripe',
			detail: `It is what the guest paid, minus any cash back or cleaning fee they earned back and our ${payouts.feePercent}% + ${payouts.feeFixedCents}¢ fee. Guests pay no service fee.`
		},
		{
			title: 'Stripe clears the money',
			detail: 'Until it clears, it shows as clearing under Pending.'
		},
		{
			title: 'It goes to your bank',
			detail: `${scheduleWords(schedule)} It goes to ${bankWords(activity?.bank ?? null)}. Your bank may take a few business days to show it.`
		}
	]);
</script>

<section class="card" aria-labelledby="steps-title">
	<h2 id="steps-title">How your money gets sent</h2>
	<ol>
		{#each steps as step (step.title)}
			<li>
				<strong>{step.title}</strong>
				<span>{step.detail}</span>
			</li>
		{/each}
	</ol>
	{#if payouts.ready && sendsAutomatically(schedule)}
		<p>There is nothing to press. Payouts go out on their own.</p>
	{/if}
	<p>
		You set cash back or a cleaning fee for each listing. Cash back is never more than 25% of what
		the guest paid, and our fee is worked out before it. A cleaning fee goes back to the guest for
		each chore photo you do not reject, and our fee applies only to what you keep. Questions about a
		payout? Email <a href="mailto:{CONTACT_SUPPORT}">{CONTACT_SUPPORT}</a>.
	</p>
</section>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: var(--bg-space-card);
		border-radius: var(--bg-radius-photo);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	ol {
		display: flex;
		flex-direction: column;
		gap: 16px;
		margin: 0;
		padding: 0;
		list-style: none;
		counter-reset: step;
	}
	li {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr);
		column-gap: 12px;
		counter-increment: step;
	}
	li::before {
		content: counter(step);
		display: grid;
		grid-row: span 2;
		place-items: center;
		align-self: start;
		width: 28px;
		height: 28px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		font-size: 13px;
		font-weight: 600;
	}
	strong {
		font-size: 15px;
		font-weight: 500;
		line-height: 28px;
	}
	span,
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
		overflow-wrap: anywhere;
	}
	a {
		color: inherit;
	}
</style>
