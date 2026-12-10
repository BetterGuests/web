<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { BrandLoader } from '#lib/brand/index.ts';
	import { resolveDestination } from '#lib/auth/paths.ts';
	import { openAuth } from '#lib/auth/authOverlay.svelte.ts';

	onMount(() => {
		const next = resolveDestination(page.url);
		void goto(resolve('/'), { replace: true }).then(() => {
			openAuth({ next });
		});
	});
</script>

<BrandLoader message="Signing you in" minHeight="100dvh" />
