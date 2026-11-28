<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { finishPmsSignIn } from '#lib/api/pms.ts';
	import { BrandLoader } from '#lib/brand/index.ts';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import PmsImportOverlay from '#lib/components/PmsImportOverlay.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { PMS_PROVIDERS } from '#lib/content/pmsProviders.ts';
	import { asSentence } from '#lib/stays/pmsImport.ts';
	import { takePmsReturn } from '#lib/stays/pmsReturn.ts';

	const NOT_FINISHED = 'The sign in did not finish. Connect again from your listings.';

	const provider = $derived(
		PMS_PROVIDERS.find((system) => system.signIn && system.id === page.params.provider) ?? null
	);

	let connecting = $state(true);
	let pass = $state('');
	let open = $state(false);
	let failure = $state('');

	async function finish() {
		const returned = takePmsReturn(sessionStorage, page.url.pathname);
		if (!provider || !returned) {
			failure = NOT_FINISHED;
			connecting = false;
			return;
		}
		try {
			pass = await finishPmsSignIn(provider.id, returned.code, returned.state);
			open = true;
		} catch (error) {
			const reason = failureOf(error).message;
			failure = reason ? asSentence(reason) : NOT_FINISHED;
		} finally {
			connecting = false;
		}
	}

	onMount(() => {
		void finish();
	});
</script>

<DashboardPage title={provider?.name ?? 'Property system'}>
	{#if connecting}
		<div class="bg-state-fill" aria-busy="true"><BrandLoader /></div>
	{:else}
		<ProfileEmpty
			image="/icons/house.webp"
			title={failure ? 'Not connected' : `${provider?.name ?? ''} is connected`}
			message={failure || 'Your imported places are saved as drafts in your listings.'}
			actionLabel="Back to listings"
			href="{resolve('/account')}#listings"
		/>
	{/if}
</DashboardPage>

{#if pass}
	<PmsImportOverlay bind:open start={provider} {pass} />
{/if}
