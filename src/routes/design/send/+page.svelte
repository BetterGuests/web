<script lang="ts">
	// Dev-only example: the feedback form as guests see it, with a pretend send.
	import { page } from '$app/state';
	import DartSendButton from '#lib/components/DartSendButton.svelte';
	import { openFeedback } from '#lib/feedback/feedbackOverlay.svelte.ts';
	import { sendThenFly } from '#lib/ui/dartSend.ts';

	let message = $state('');
	let sending = $state(false);
	let sent = $state(false);
	let flyDart: (() => Promise<void>) | undefined = $state();

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (sending || message.trim() === '') return;
		sending = true;
		// A stand-in for the real request, then the same step the real dialogs use.
		const pretend = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 600));
		void sendThenFly(pretend, flyDart, () => (sending = false)).then(() => {
			sent = true;
		});
	}

	function again() {
		sent = false;
		message = '';
	}
</script>

<svelte:head>
	<title>Send button example · Better Guests</title>
</svelte:head>

<main>
	<section class="card" aria-labelledby="send-h">
		{#if sent}
			<div role="status" class="done">
				<h1 id="send-h">Feedback sent</h1>
				<p>Only the Better Guests team can see it.</p>
				<button type="button" class="again" onclick={again}>Try it again</button>
			</div>
		{:else}
			<form onsubmit={submit}>
				<h1 id="send-h">Send feedback</h1>
				<p class="note">Example page: nothing is really sent.</p>
				<label class="field">
					<span>Your idea</span>
					<textarea
						bind:value={message}
						rows="4"
						required
						placeholder="Type anything, then press Send feedback"></textarea>
				</label>
				<DartSendButton
					bind:fly={flyDart}
					label="Send feedback"
					busy={sending}
					disabled={message.trim() === ''}
				/>
			</form>
		{/if}
	</section>
	<p class="real">
		<button type="button" class="again" onclick={() => { openFeedback(page.url.pathname); }}>
			Open the site's real feedback dialog
		</button>
		<span>It sends to the API, so here it only flies when a test stands in for the server.</span>
	</p>
</main>

<style>
	main {
		display: grid;
		place-items: center;
		align-content: center;
		min-height: 100dvh;
		padding: 260px 24px 80px;
		box-sizing: border-box;
		background: var(--bg-ground);
		color: var(--bg-ink);
	}
	.card {
		width: min(440px, 100%);
		padding: 28px;
		border-radius: 24px;
		background: var(--bg-card);
		box-shadow: 0 1px 3px rgb(0 0 0 / 0.08);
	}
	form,
	.done {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	h1 {
		margin: 0;
		font-size: 24px;
	}
	.note,
	.done p {
		margin: 0;
		opacity: 0.7;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	textarea {
		padding: 12px;
		border: 1px solid rgb(0 0 0 / 0.15);
		border-radius: 14px;
		font: inherit;
		resize: vertical;
		background: transparent;
		color: inherit;
	}
	.real {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		margin: 28px 0 0;
		font-size: 14px;
		opacity: 0.85;
		text-align: center;
	}
	.again {
		align-self: flex-start;
		padding: 10px 16px;
		border: 1px solid rgb(0 0 0 / 0.2);
		border-radius: 999px;
		background: transparent;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}
</style>
