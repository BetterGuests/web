<script lang="ts">
	import { resolve } from '$app/paths';
	import Stamp from '#lib/components/Stamp.svelte';

	interface Props {
		hideOnMobile?: boolean;
		linked?: boolean;
		size?: number;
	}

	let { hideOnMobile = false, linked = true, size = 26 }: Props = $props();
</script>

<svelte:element
	this={linked ? 'a' : 'span'}
	class="brand"
	class:hide-mobile={hideOnMobile}
	href={linked ? resolve('/') : undefined}
	style:--logo-size="{size}px"
>
	<Stamp size={Math.round(size * 1.15)} color="var(--bg-accent)" />
	<span class="wordmark">better-guests</span>
</svelte:element>

<style>
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		color: var(--bg-ink);
		text-decoration: none;
		user-select: none;
	}
	.wordmark {
		font-family: var(--bg-sans);
		font-weight: 700;
		letter-spacing: -0.04em;
		text-transform: lowercase;
		color: var(--bg-accent);
		font-size: var(--logo-size);
	}
	.brand:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (max-width: 720px) {
		.hide-mobile {
			display: none;
		}
	}
</style>
