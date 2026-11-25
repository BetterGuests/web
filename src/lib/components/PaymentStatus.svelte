<script lang="ts">
	import { tick } from 'svelte';
	import { Button } from '#lib/brand/index.ts';
	import { fireworks } from '#lib/brand/components/celebrate.ts';
	import { RESULT_COPY, type PaymentResult } from '#lib/checkout/paymentResult.ts';

	interface Props {
		result: PaymentResult | null;
		detail?: string;
		onprimary?: () => void;
		onsecondary?: () => void;
	}

	let { result, detail = '', onprimary, onsecondary }: Props = $props();

	const CELEBRATION_COLORS = ['#22C55E', '#15803D', '#C9A24B', '#EADFCB'];

	let panel = $state<HTMLDivElement>();

	const copy = $derived(result ? RESULT_COPY[result] : null);
	const tone = $derived(
		result === 'success' ? 'good' : result === 'processing' || result === 'delayed' ? 'wait' : 'bad'
	);

	$effect(() => {
		if (!result) return;
		if (result === 'success') void fireworks({ shells: 8, palette: CELEBRATION_COLORS });
		void tick().then(() => {
			(panel?.querySelector<HTMLElement>('button') ?? panel)?.focus();
		});
		const overflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = overflow;
		};
	});

	function keepFocusInside(event: KeyboardEvent) {
		if (!result || event.key !== 'Tab' || !panel) return;
		const buttons = [...panel.querySelectorAll<HTMLElement>('button')];
		const first = buttons[0];
		const last = buttons.at(-1);
		if (!first || !last) {
			event.preventDefault();
			panel.focus();
			return;
		}
		const leaving = event.shiftKey ? first : last;
		if (document.activeElement === leaving || !panel.contains(document.activeElement)) {
			event.preventDefault();
			(event.shiftKey ? last : first).focus();
		}
	}
</script>

<svelte:window onkeydown={keepFocusInside} />

{#if result && copy}
	<div class="veil">
		<div
			bind:this={panel}
			class="panel"
			role="dialog"
			aria-modal="true"
			aria-labelledby="payment-status-title"
			aria-describedby="payment-status-body"
			tabindex="-1"
		>
			<span class="mark {tone}" aria-hidden="true">
				{#if result === 'processing'}
					<span class="spinner"></span>
				{:else}
					<svg
						width="32"
						height="32"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.4"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						{#if tone === 'good'}
							<path d="M5 12.5 10 17.5 19 7.5" />
						{:else if tone === 'wait'}
							<circle cx="12" cy="12" r="9" />
							<path d="M12 7v5l3 2" />
						{:else}
							<path d="M7 7l10 10M17 7 7 17" />
						{/if}
					</svg>
				{/if}
			</span>
			<h2 id="payment-status-title">{copy.title}</h2>
			<p id="payment-status-body" aria-live="polite">{detail === '' ? copy.body : detail}</p>
			{#if copy.primary !== undefined || copy.secondary !== undefined}
				<div class="actions">
					{#if copy.primary}
						<Button fullWidth onclick={onprimary}>{copy.primary}</Button>
					{/if}
					{#if copy.secondary}
						<Button variant="ghost" fullWidth onclick={onsecondary}>{copy.secondary}</Button>
					{/if}
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.veil {
		position: fixed;
		inset: 0;
		z-index: 1000;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 20px;
		background: rgba(21, 18, 15, 0.55);
		backdrop-filter: blur(4px);
	}
	.panel {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		box-sizing: border-box;
		width: min(420px, 100%);
		max-height: 100%;
		padding: 36px 28px 24px;
		overflow-y: auto;
		border-radius: var(--bg-radius-card);
		background: var(--bg-card);
		color: var(--bg-ink);
		box-shadow: var(--bg-shadow-floating);
		text-align: center;
	}
	.panel:focus {
		outline: 0;
	}
	.mark {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 72px;
		height: 72px;
		margin-bottom: 8px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
	}
	.mark.good {
		background: var(--bg-verified-bg);
		color: var(--bg-verified-ink);
	}
	.mark.bad {
		color: var(--bg-error);
	}
	.spinner {
		width: 34px;
		height: 34px;
		box-sizing: border-box;
		border: 3px solid var(--bg-hairline);
		border-top-color: var(--bg-ink);
		border-radius: var(--bg-radius-pill);
		animation: spin 800ms linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation-duration: 2.4s;
		}
	}
	h2 {
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.5;
	}
	.actions {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: 100%;
		margin-top: 18px;
	}
	.actions :global(.bg-button.ghost) {
		text-decoration: none;
	}
	.actions :global(.bg-button.ghost:hover) {
		background: var(--bg-sunken);
	}
</style>
