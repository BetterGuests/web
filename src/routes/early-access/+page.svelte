<script lang="ts">
	import EarlyAccess from '#lib/components/EarlyAccess.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<EarlyAccess wrongPassword={form?.wrongPassword ?? false} />
