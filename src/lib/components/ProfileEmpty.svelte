<script lang="ts">
	import { Button } from '#lib/brand/index.ts';

	interface Props {
		image: string;
		title: string;
		message?: string;
		actionLabel?: string;
		href?: string;
		onaction?: () => void;
		minHeight?: string;
		reserveAction?: boolean;
	}

	let { image, title, message, actionLabel, href, onaction, minHeight, reserveAction }: Props =
		$props();
</script>

<div class="empty" style:min-height={minHeight}>
	<img class="art" src={image} alt="" width="160" height="160" draggable="false" />
	<h3 class="title">{title}</h3>
	{#if message}<p class="message">{message}</p>{/if}
	{#if actionLabel}
		<div class="action">
			<Button {href} onclick={onaction} variant="secondary" size="md">{actionLabel}</Button>
		</div>
	{:else if reserveAction}
		<div class="action hidden" aria-hidden="true" inert>
			<Button variant="secondary" size="md">Placeholder</Button>
		</div>
	{/if}
</div>

<style>
	.hidden {
		visibility: hidden;
	}
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 100%;
		min-height: var(--bg-state-min-height);
		padding: 32px 24px;
		text-align: center;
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
	}
	.message {
		margin: 0;
		max-width: 40ch;
		color: var(--bg-ink-2);
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.action {
		margin-top: 20px;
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
