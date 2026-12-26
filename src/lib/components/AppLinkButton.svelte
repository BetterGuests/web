<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		href: string;
		icon?: string;
		tilt?: string;
		children: Snippet;
		onclick?: () => void;
	}

	let { href, icon, tilt, children, onclick }: Props = $props();

	const target = $derived(new URL(href));
</script>

<a
	class="app-link"
	href={`https://${target.host}${target.pathname}${target.search}${target.hash}`}
	target="_blank"
	rel="noopener noreferrer"
	{onclick}
>
	{#if icon}<img src={icon} alt="" width="24" height="24" style:--tilt={tilt} />{/if}
	{@render children()}
</a>

<style>
	.app-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		min-height: 44px;
		padding: 0 16px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font-size: 14px;
		font-weight: 500;
		text-decoration: none;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	img {
		flex-shrink: 0;
		border-radius: 22%;
		background: #fff;
		box-shadow:
			0 0 0 1px var(--bg-secondary-border),
			0 6px 16px rgba(0, 0, 0, 0.12);
		transition:
			rotate var(--bg-hover-time) var(--bg-hover-ease),
			scale var(--bg-hover-time) var(--bg-hover-ease);
	}
	.app-link:hover img,
	.app-link:focus-visible img {
		rotate: var(--tilt);
		scale: 1.05;
	}
	@media (prefers-reduced-motion: reduce) {
		img {
			transition: none;
		}
	}
	.app-link:hover {
		background: var(--bg-clear);
	}
	.app-link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
</style>
