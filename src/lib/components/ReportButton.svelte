<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import Icon from '#lib/components/Icon.svelte';
	import ReportDialog from '#lib/components/ReportDialog.svelte';
	import type { ReportContext, ReportTarget } from '#lib/reports/reports.ts';
	import { signedInToReport } from '#lib/reports/startReport.ts';

	interface Props {
		target: ReportTarget;
		label: string;
		name?: string;
		context?: ReportContext;
		places?: readonly { id: string; title: string }[];
		stayStarted?: boolean;
	}

	let { target, label, name, context, places, stayStarted }: Props = $props();

	let open = $state(false);

	async function start() {
		if (await signedInToReport()) open = true;
	}
</script>

<Button variant="ghost" size="sm" onclick={start}>
	{#snippet leading()}<Icon name="flag" size={16} />{/snippet}
	{label}
</Button>
<ReportDialog bind:open {target} {name} {context} {places} {stayStarted} />
