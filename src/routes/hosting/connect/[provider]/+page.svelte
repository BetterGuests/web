<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { finishPmsSignIn } from '#lib/api/pms.ts';
	import { BrandLoader } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';
	import { holdPmsPass } from '#lib/stays/pmsHandoff.ts';
	import { asSentence } from '#lib/stays/pmsImport.ts';
	import { takePmsReturn } from '#lib/stays/pmsReturn.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const NOT_FINISHED = 'The sign in did not finish. Connect again from your listings.';

	const provider = $derived(
		PMS_PROVIDERS.find((system) => system.signIn && system.id === page.params.provider) ?? null
	);

	let left = false;

	async function signInProblem(): Promise<string> {
		const returned = takePmsReturn(sessionStorage, page.url.pathname);
		if (!provider || !returned) return NOT_FINISHED;
		try {
			const pass = await finishPmsSignIn(provider.id, returned.code, returned.state);
			if (!left) holdPmsPass({ provider, pass });
			return '';
		} catch (error) {
			const reason = failureOf(error).message;
			return reason ? asSentence(reason) : NOT_FINISHED;
		}
	}

	async function finish() {
		const problem = await signInProblem();
		if (left) return;
		if (problem) showToast(problem);
		await goto(resolve('/hosting/listings'), { replace: true });
	}

	onMount(() => {
		void finish();
		return () => {
			left = true;
		};
	});
</script>

<DashboardPage title={provider?.name ?? 'Property system'}>
	<div class="bg-state-fill" aria-busy="true"><BrandLoader /></div>
</DashboardPage>
