<script lang="ts">
	import { Button, CheckMark } from '#lib/brand/index.ts';
	import { DECISION_COPY } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';

	interface Props {
		session: IdSession;
		onretry?: () => void;
		doneHref?: string;
		replacing?: boolean;
	}

	let { session, onretry, doneHref = '/', replacing = false }: Props = $props();
</script>

<section class="result" aria-live="polite">
	{#if session.state === 'verified'}
		<CheckMark checked size={40} />
		<h2>ID reviewed</h2>
		<p>
			A BetterGuest team member reviewed a government ID for your account. Your photos have been
			deleted.
		</p>
		<Button variant="primary" fullWidth href={doneHref}>Continue</Button>
	{:else if session.state === 'manual_review' || session.state === 'processing'}
		<h2>Sent for review</h2>
		<p>
			A BetterGuest team member will look at your photos, usually within a day. We’ll let you know.
			You can close this page.
		</p>
		{#if replacing}<p>Your current ID stays verified while we check.</p>{/if}
		<Button variant="secondary" fullWidth href={doneHref}>Done</Button>
	{:else if session.state === 'rejected' || session.state === 'revoked'}
		<h2>We couldn’t accept this ID</h2>
		<p>
			{DECISION_COPY[session.decisionReason] ?? 'Your check wasn’t accepted.'} Your photos have been or
			will shortly be deleted.
		</p>
		{#if replacing}<p>Your current ID is still verified.</p>{/if}
		<p>
			You can try again with a clearer photo or a different ID, or contact us if you think this is
			wrong.
		</p>
		{#if onretry}<Button variant="primary" fullWidth onclick={onretry}>Try again</Button>{/if}
		<Button variant="link" href="/help">Contact us</Button>
	{:else}
		<h2>This check has ended</h2>
		<p>It was cancelled or ran out of time, and any photos were deleted.</p>
		{#if onretry}<Button variant="primary" fullWidth onclick={onretry}>Start again</Button>{/if}
	{/if}
</section>

<style>
	.result {
		display: grid;
		gap: 12px;
		justify-items: start;
	}
	h2 {
		margin: 0;
	}
	p {
		margin: 0;
	}
</style>
