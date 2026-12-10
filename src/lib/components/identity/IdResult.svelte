<script lang="ts">
	import { failureOf } from '#lib/api/api.ts';
	import { Button, CheckMark } from '#lib/brand/index.ts';
	import ConfirmDelete from '#lib/components/ConfirmDelete.svelte';
	import { DECISION_COPY } from '#lib/identity/flow.ts';
	import type { IdSession } from '#lib/identity/types.ts';

	interface Props {
		session: IdSession;
		onretry?: () => void;
		onwithdraw?: () => Promise<void>;
		doneHref?: string;
		replacing?: boolean;
	}

	let { session, onretry, onwithdraw, doneHref = '/', replacing = false }: Props = $props();

	let confirming = $state(false);
	let withdrawing = $state(false);
	let failure = $state('');

	async function withdraw() {
		withdrawing = true;
		failure = '';
		try {
			await onwithdraw?.();
			confirming = false;
		} catch (error) {
			failure =
				failureOf(error).message ||
				'We couldn’t withdraw this check. Check your connection, then withdraw it again.';
		} finally {
			withdrawing = false;
		}
	}
</script>

<section class="result" aria-live="polite">
	{#if session.state === 'verified'}
		<CheckMark checked size={40} />
		<h2>ID reviewed</h2>
		<p>Your photos have been deleted.</p>
		<Button variant="primary" fullWidth href={doneHref}>Continue</Button>
	{:else if session.state === 'manual_review' || session.state === 'processing'}
		<h2>Sent for review</h2>
		<p>Usually reviewed within a day.</p>
		{#if replacing}<p>Your current ID stays verified while we check.</p>{/if}
		<Button variant="secondary" fullWidth href={doneHref}>Done</Button>
		{#if onwithdraw && session.state === 'manual_review'}
			<Button variant="ghost" fullWidth onclick={() => (confirming = true)}>
				Withdraw and delete my photos
			</Button>
		{/if}
	{:else if session.state === 'rejected' || session.state === 'revoked'}
		<h2>ID not accepted</h2>
		<p>
			{DECISION_COPY[session.decisionReason] ?? 'Your check wasn’t accepted.'} Your photos have been or
			will shortly be deleted.
		</p>
		{#if replacing}<p>Your current ID is still verified.</p>{/if}
		<p>Try a clearer photo or a different ID.</p>
		{#if onretry}<Button variant="primary" fullWidth onclick={onretry}>Try again</Button>{/if}
		<Button variant="link" href="/help">Contact us</Button>
	{:else}
		<h2>This check has ended</h2>
		<p>Any photos were deleted.</p>
		{#if onretry}<Button variant="primary" fullWidth onclick={onretry}>Start again</Button>{/if}
	{/if}
</section>

<ConfirmDelete
	bind:open={confirming}
	title="Withdraw this check?"
	message="We’ll delete your photos now and end this check. You can start again with ID only."
	busy={withdrawing}
	error={failure}
	confirmLabel="Withdraw"
	busyLabel="Withdrawing…"
	cancelLabel="Keep my check"
	onconfirm={withdraw}
/>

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
