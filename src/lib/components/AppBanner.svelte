<script lang="ts">
	import { onMount } from 'svelte';
	import { Button, CloseButton } from '#lib/brand/index.ts';
	import Stamp from '#lib/components/Stamp.svelte';
	import { appStoreUrl, mobilePlatform } from '#lib/app/appLinks.ts';

	const DISMISSED_KEY = 'bg.app-banner-dismissed';

	let href = $state<string | null>(null);

	onMount(() => {
		try {
			if (sessionStorage.getItem(DISMISSED_KEY)) return;
		} catch {
			// Storage can be blocked; show the banner anyway.
		}
		const platform = mobilePlatform(navigator.userAgent, navigator.maxTouchPoints);
		if (platform) href = appStoreUrl(platform);
	});

	function dismiss() {
		href = null;
		try {
			sessionStorage.setItem(DISMISSED_KEY, '1');
		} catch {
			// Ignore: it simply reappears on the next visit.
		}
	}
</script>

{#if href}
	<aside class="app-banner" aria-label="Better Guests app">
		<CloseButton label="Dismiss" tone="bare" size="sm" onclick={dismiss} />
		<span class="mark"><Stamp size={36} color="var(--bg-accent)" /></span>
		<div class="text">
			<strong>Better Guests</strong>
			<span>Open in the Better Guests app</span>
		</div>
		<Button {href} size="sm" variant="accent">Open</Button>
	</aside>
{/if}

<style>
	.app-banner {
		display: flex;
		align-items: center;
		gap: 10px;
		box-sizing: border-box;
		width: 100%;
		padding: 10px 16px 10px 8px;
		border-bottom: 1px solid var(--bg-sunken);
		background: var(--bg-card);
		color: var(--bg-ink);
		font-family: var(--bg-sans);
	}
	.mark {
		display: flex;
		flex: 0 0 auto;
	}
	.text {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-width: 0;
		font-size: 13px;
		line-height: 1.3;
	}
	.text strong {
		font-size: 15px;
		font-weight: 600;
	}
	.text span {
		overflow: hidden;
		color: var(--bg-ink-2);
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	@media (min-width: 721px) {
		.app-banner {
			display: none;
		}
	}
</style>
