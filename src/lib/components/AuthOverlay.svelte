<script lang="ts">
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk';
	import AuthFlow from '#lib/components/AuthFlow.svelte';
	import IdCheck from '#lib/components/IdCheck.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import NameStep from '#lib/components/NameStep.svelte';
	import { authOverlay, closeAuth, finishAuth, openAuth } from '#lib/auth/authOverlay.svelte.ts';
	import { isAuthPath } from '#lib/auth/paths.ts';
	import { claimIdResume } from '#lib/auth/resumeIdCheck.ts';
	import { getPersonaEnvironmentId } from '#lib/auth/personaConfig.ts';
	import { nextOnboardingStep } from '#lib/auth/onboarding.ts';
	import type { OnboardingStep } from '#lib/auth/types.ts';
	import { rememberedFromUser, writeRemembered } from '#lib/auth/rememberedUser.ts';

	type AuthStep = 'choose' | 'welcome' | 'code';
	type Phase = 'auth' | 'checking' | OnboardingStep;

	const TITLES: Record<AuthStep | Exclude<Phase, 'auth'>, string> = {
		choose: 'Log in or sign up',
		welcome: 'Log in',
		code: 'Confirm it’s you',
		checking: 'One moment',
		name: 'Finish your account',
		id: 'Verify your ID'
	};

	const ctx = useClerkContext();

	let step = $state<AuthStep>('choose');
	let phase = $state<Phase>('auth');
	let flow = $state<{ back: () => void }>();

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
			void advance();
		}
	});

	$effect(() => {
		if (!ctx.user || authOverlay.isOpen || isAuthPath(page.url.pathname)) return;
		if (claimIdResume()) openAuth({ requireId: true });
	});

	async function advance() {
		const session = authOverlay.session;
		const next = await nextOnboardingStep(ctx.user, { requireId: authOverlay.requireId });
		if (!authOverlay.isOpen || session !== authOverlay.session) return;
		if (next) phase = next;
		else await finishAuth();
	}

	function afterName() {
		phase = 'checking';
		void advance();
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
		{:else}
			<IdCheck
				environmentId={getPersonaEnvironmentId()}
				replace
				purpose="book"
				onverified={() => {
					void finishAuth();
				}}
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
