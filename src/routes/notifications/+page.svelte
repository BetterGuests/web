<script lang="ts">
	import NotificationList from '#lib/components/NotificationList.svelte';
	import PageShell from '#lib/components/PageShell.svelte';

	let list = $state<{ refresh: () => Promise<void> }>();
</script>

<PageShell title="Notifications" narrow onrefresh={() => list?.refresh()}>
	<NotificationList bind:this={list} />
</PageShell>
