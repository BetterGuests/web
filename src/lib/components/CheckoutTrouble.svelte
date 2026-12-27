<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { FailedCheckout } from '#lib/api/checkoutQuote.ts';
	import { idCheckPath } from '#lib/auth/hostGate.ts';
	import { Button } from '#lib/brand/index.ts';
	import { basicsPath } from '#lib/trust/status.ts';

	interface Props {
		problem: FailedCheckout;
		onretry: () => void;
		onsignin: () => void;
	}

	let { problem, onretry, onsignin }: Props = $props();

	const returnTo = $derived(`${page.url.pathname}${page.url.search}`);
</script>

<div class="problem" role="alert">
	<p class="title">{problem.title}</p>
	{#if problem.body}<p class="reason">{problem.body}</p>{/if}
</div>
{#if problem.needsSignIn}
	<Button size="md" variant="secondary" fullWidth onclick={onsignin}>Sign in</Button>
{:else if problem.needsBasics}
	<Button size="md" variant="secondary" fullWidth href={resolve(basicsPath(returnTo) as '/')}>
		Finish my account
	</Button>
{:else if problem.needsIdCheck}
	<Button size="md" variant="secondary" fullWidth href={resolve(idCheckPath(returnTo) as '/')}>
		Verify my ID
	</Button>
{:else if problem.canRetry}
	<Button size="md" variant="secondary" fullWidth onclick={onretry}>Try again</Button>
{/if}

<style>
	.problem {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	p {
		margin: 0;
	}
	.title {
		color: var(--bg-ink);
		font-weight: 600;
	}
	.reason {
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.5;
	}

	@media (prefers-reduced-motion: no-preference) {
		.problem {
			animation: bg-fade-in var(--bg-hover-time) var(--bg-hover-ease) both;
		}
	}
</style>
