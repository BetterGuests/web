<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { authToken } from '#lib/api/api.ts';
	import { BrandLoader } from '#lib/brand/index.ts';
	import { RECHECKED_PARAM, safeAdminReturn } from '#lib/admin/gate.ts';

	onMount(() => {
		const next = new URL(safeAdminReturn(page.url.searchParams.get('next')), page.url.origin);
		next.searchParams.set(RECHECKED_PARAM, '1');
		void authToken().finally(() => {
			window.location.replace(next.toString());
		});
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<BrandLoader message="Checking your session" />
