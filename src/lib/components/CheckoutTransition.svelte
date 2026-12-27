<script lang="ts">
	import { BrandLoader, Button } from '#lib/brand/index.ts';
	import { showDialog } from '#lib/ui/showDialog.ts';

	interface Props {
		url: string;
		dates: string;
		pickDatesAgain: boolean;
		bookingEmail: string;
		onleave: () => void;
	}

	let { url, dates, pickDatesAgain, bookingEmail, onleave }: Props = $props();

	const waits = $derived(pickDatesAgain || bookingEmail !== '');
</script>

<dialog
	aria-label="Going to your host’s checkout"
	{@attach showDialog}
	oncancel={(event) => {
		event.preventDefault();
	}}
>
	<div class="content">
		{#if url && pickDatesAgain}
			<h2>Pick your dates again</h2>
			<p>Your host’s page can’t get your dates from us. Pick these dates there:</p>
			<p class="strong">{dates}</p>
		{:else if url && bookingEmail}
			<h2>Keep the email you see there</h2>
			<p>
				Your host’s checkout fills in an email we made for this booking. It lets you and your host
				message on Better Guests. We send every email to your own inbox too.
			</p>
			<p class="strong address">{bookingEmail}</p>
		{:else}
			<div class="loading">
				<BrandLoader message="Taking you to your host’s checkout" minHeight="0" />
			</div>
		{/if}
		{#if url}
			<Button size="md" variant={waits ? 'accent' : 'secondary'} fullWidth onclick={onleave}>
				{waits ? 'Go to host’s checkout' : 'Open it now'}
			</Button>
		{/if}
	</div>
</dialog>

<style>
	dialog {
		box-sizing: border-box;
		width: 100vw;
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 24px;
		border: 0;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.content {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		max-width: 360px;
		min-height: 100%;
		margin: 0 auto;
		text-align: center;
	}
	.loading {
		margin-bottom: 20px;
	}
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.2;
	}
	p {
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
	.strong {
		margin-bottom: 8px;
		color: var(--bg-ink);
		font-size: 18px;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.address {
		font-size: 14px;
	}
</style>
