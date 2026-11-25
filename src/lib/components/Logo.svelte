<script lang="ts">
	import { resolve } from '$app/paths';
	import Stamp from '#lib/components/Stamp.svelte';

	interface Props {
		hideOnMobile?: boolean;
	}

	let { hideOnMobile = false }: Props = $props();
</script>

<a class="brand" class:hide-mobile={hideOnMobile} href={resolve('/')}>
	<Stamp size={30} color="var(--bg-accent)" />
	<span class="wordmark">better-guests</span>
</a>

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
		font-size: 26px;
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
