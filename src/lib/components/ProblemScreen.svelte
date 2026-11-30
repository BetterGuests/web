<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { failureOf } from '#lib/api/api.ts';
	import { requestSignIn } from '#lib/auth/authOverlay.svelte.ts';
	import { TopBar } from '#lib/brand/index.ts';
	import StateScreen from '#lib/components/StateScreen.svelte';
	import { problemFor } from '#lib/content/errorKinds.ts';

	const UNEXPECTED_STATUS = 500;

	interface Props {
		error?: unknown;
		onretry?: () => unknown;
		backHref?: string;
		barTitle?: string;
	}

	let { error, onretry, backHref, barTitle = '' }: Props = $props();

	const status = $derived(error ? failureOf(error).status : UNEXPECTED_STATUS);
	const problem = $derived(problemFor(status));
	const atHome = $derived(page.url.pathname === '/');
	const actionLabel = $derived(
		{ signIn: 'Sign in', retry: 'Try again', none: undefined }[problem.action]
	);

	async function retry() {
		if (onretry) await onretry();
		else window.location.reload();
	}

	async function act() {
		if (problem.action === 'signIn' && !(await requestSignIn())) return;
		await retry();
	}
</script>

<div class="problem" class:standalone={backHref !== undefined}>
	{#if backHref !== undefined}
		<TopBar {backHref} title={barTitle} />
	{/if}
	<div class="middle">
		<StateScreen
			role="alert"
			image={problem.image}
			alt={problem.alt}
			title={problem.title}
			message={problem.message}
			{actionLabel}
			onaction={act}
			href={atHome ? undefined : resolve('/')}
			hrefLabel="Go home"
			fill={backHref === undefined}
		/>
	</div>
</div>

<style>
	.problem {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		width: 100%;
		min-height: 0;
	}
	.standalone {
		min-height: 100dvh;
		max-width: calc(var(--bg-detail-max) + 2 * var(--bg-page-x));
		margin: 0 auto;
		padding: 8px var(--bg-page-x) max(24px, env(safe-area-inset-bottom));
	}
	.middle {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
	}
</style>
