<script>
	import { useClerkContext } from 'svelte-clerk';
	import AuthFlow from '#lib/AuthFlow.svelte';
	import IdCheck from '#lib/IdCheck.svelte';
	import Modal from '#lib/Modal.svelte';
	import NameStep from '#lib/NameStep.svelte';
	import { authOverlay, closeAuth, finishAuth } from '#lib/authOverlay.svelte.js';
	import { getPersonaEnvironmentId, nextOnboardingStep } from '#lib/onboarding.js';
	import { rememberedFromUser, writeRemembered } from '#lib/rememberedUser.js';

	const TITLES = {
		choose: 'Log in or sign up',
		welcome: 'Log in',
		code: 'Confirm it’s you',
		checking: 'One moment',
		name: 'Finish your account',
		id: 'Verify your ID'
	};

	const ctx = useClerkContext();

	/** @type {'choose' | 'welcome' | 'code'} */
	let step = $state('choose');
	/** @type {'auth' | 'checking' | 'name' | 'id'} */
	let phase = $state('auth');
	/** @type {{back: () => void} | undefined} */
	let flow = $state();

	const everOpened = $derived(authOverlay.session > 0);
	const title = $derived(phase === 'auth' ? TITLES[step] : TITLES[phase]);

	$effect(() => {
		const user = ctx.user;
		if (!user) return;
		const remembered = rememberedFromUser(user);
		if (remembered) writeRemembered(remembered);
	});

	$effect(() => {
		if (!authOverlay.isOpen) phase = 'auth';
	});

	$effect(() => {
		if (authOverlay.isOpen && ctx.user && phase === 'auth') {
			phase = 'checking';
			advance();
		}
	});

	async function advance() {
		const next = await nextOnboardingStep(ctx.user, { requireId: authOverlay.requireId });
		if (!authOverlay.isOpen) return;
		if (next) phase = next;
		else await finishAuth();
	}

	function afterName() {
		phase = 'checking';
		advance();
	}
</script>

<Modal
	narrow
	{title}
	bind:open={authOverlay.isOpen}
	onclose={closeAuth}
	onback={phase === 'auth' && step === 'code' ? () => flow?.back() : undefined}
>
	{#if everOpened}
		{#if phase === 'auth'}
			{#key authOverlay.session}
				<AuthFlow bind:this={flow} bind:step active={authOverlay.isOpen} />
			{/key}
		{:else if phase === 'checking'}
			<p class="status" role="status">Setting things up…</p>
		{:else if phase === 'name'}
			<NameStep user={ctx.user} onsaved={afterName} />
		{:else if phase === 'id'}
			<IdCheck
				environmentId={getPersonaEnvironmentId()}
				replace
				onverified={() => finishAuth()}
				onageneeded={closeAuth}
			/>
		{/if}
	{/if}
</Modal>

<style>
	.status {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
	}
</style>
