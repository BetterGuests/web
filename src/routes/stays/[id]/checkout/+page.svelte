<script lang="ts">
	import { resolve } from '$app/paths';
	import { hostCheckout } from '#lib/api/hostCheckout.ts';
	import { Button } from '#lib/brand/index.ts';
	import HostHandoff from '#lib/components/HostHandoff.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageShell title="Before you pay" column="card">
	<p class="place">{data.title}</p>
	<HostHandoff
		listingId={data.id}
		stay={data.stay}
		guests={data.guests}
		fetchQuote={hostCheckout(data.bookingLink)}
	/>
	<Button size="md" variant="ghost" fullWidth href={resolve('/stays/[id]', { id: data.id })}>
		Back to the stay
	</Button>
</PageShell>

<style>
	.place {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 16px;
	}
</style>
