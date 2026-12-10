<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { finishPmsSignIn } from '#lib/api/pms.ts';
	import { BrandLoader } from '#lib/brand/index.ts';
	import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';
	import { holdPmsPass } from '#lib/stays/pmsHandoff.ts';
	import { asSentence } from '#lib/stays/pmsImport.ts';
	import { takePmsReturn } from '#lib/stays/pmsReturn.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	const NOT_FINISHED = 'The sign in did not finish. Connect again to continue.';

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
		await goto(resolve('/onboarding/step-2-import'), { replace: true });
	}

	onMount(() => {
		void finish();
		return () => {
			left = true;
		};
	});
</script>

<svelte:head>
	<title>{provider?.name ?? 'Property system'} · Better Guests</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="bg-state-fill" aria-busy="true"><BrandLoader message="Connecting your account" /></div>
