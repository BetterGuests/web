<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import ReservationDetail from '#lib/components/ReservationDetail.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ReservationDetail {data} onreload={refreshAll} />
