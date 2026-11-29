<script lang="ts">
	import { useClerkContext } from 'svelte-clerk/client';
	import { idSkipAvailable, skipIdCheck } from '#lib/api/idSkip.ts';
	import { Banner, Button } from '#lib/brand/index.ts';
	import { celebrateVerified } from '#lib/content/verifiedBadge.svelte.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	interface Props {
		onskipped: () => void;
	}

	let { onskipped }: Props = $props();

	const ctx = useClerkContext();
	let available = $state(false);
	let busy = $state(false);
	let problem = $state('');

	$effect(() => {
		const userId = ctx.auth.userId;
		available = false;
		if (!userId) return;
		void idSkipAvailable().then((offered) => {
			if (ctx.auth.userId === userId) available = offered;
		});
	});

	async function skip() {
		if (busy) return;
		busy = true;
		problem = '';
		try {
			await skipIdCheck();
			celebrateVerified();
			onskipped();
		} catch (error) {
			problem = toastMessage(error);
		}
		busy = false;
	}
</script>

{#if available}
	{#if problem}<Banner tone="error">{problem}</Banner>{/if}
	<Button variant="secondary" fullWidth loading={busy} disabled={busy} onclick={() => void skip()}>
		Skip ID check (test)
	</Button>
{/if}
