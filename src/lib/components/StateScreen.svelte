<script lang="ts">
	import { Button } from '#lib/brand/index.ts';

	interface Props {
		image?: string;
		alt?: string;
		title: string;
		message: string;
		actionLabel?: string;
		onaction?: () => void;
		href?: string;
		hrefLabel?: string;
		role?: 'alert' | 'status';
		fill?: boolean;
	}

	let {
		image = '/icons/house.webp',
		alt = 'A 3D house',
		title,
		message,
		actionLabel,
		onaction,
		href,
		hrefLabel,
		role = 'status',
		fill = true
	}: Props = $props();

	const hasActions = $derived(Boolean(actionLabel) || Boolean(href));
</script>

<section class="state" class:fill {role}>
	<img class="art" src={image} {alt} width="160" height="160" draggable="false" />
	<h2 class="title">{title}</h2>
	<p class="message">{message}</p>
	{#if hasActions}
		<div class="actions">
			{#if actionLabel}
				<Button variant="primary" size="lg" onclick={onaction}>{actionLabel}</Button>
			{/if}
			{#if href}
				<Button {href} variant="secondary" size="lg">{hrefLabel}</Button>
			{/if}
		</div>
	{/if}
</section>

<style>
	.state {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 100%;
		padding: 48px 24px;
		text-align: center;
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.state.fill {
		min-height: max(480px, calc(100dvh - 360px));
	}
	.art {
		width: 160px;
		height: 160px;
		object-fit: contain;
		mix-blend-mode: multiply;
		user-select: none;
	}
	.title {
		margin: 8px 0 6px;
		font-family: var(--bg-sans);
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.06em;
		line-height: 1.1;
		text-wrap: balance;
	}
	.message {
		margin: 0;
		max-width: 40ch;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
		margin-top: 32px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.state {
			animation: bg-fade-in var(--motion-base) var(--ease-out) both;
		}
	}
	@media (prefers-color-scheme: dark) {
		:global(:root:not([data-theme='light'])) .art {
			mix-blend-mode: normal;
		}
	}
	:global(:root[data-theme='dark']) .art {
		mix-blend-mode: normal;
	}
</style>
