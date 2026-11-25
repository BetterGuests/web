<script lang="ts">
	import { onDestroy } from 'svelte';
	import { failureOf } from '#lib/api/api.ts';
	import {
		fetchProofStatus,
		startDocumentCheck,
		type DocumentType,
		type ProofSummary
	} from '#lib/api/proofs.ts';
	import { openIdentityFlow } from '#lib/auth/persona.ts';
	import { getPersonaEnvironmentId } from '#lib/auth/personaConfig.ts';
	import type { PersonaClient } from '#lib/auth/types.ts';
	import { Button } from '#lib/brand/index.ts';

	const CHECK_DELAYS_MS = [2000, 3000, 5000, 8000, 12000];

	type Phase = 'idle' | 'starting' | 'inprogress' | 'checking' | 'slow';

	interface Props {
		listingId: string;
		documentType: DocumentType;
		previousProofId?: string;
		onresult: (proof: ProofSummary) => void;
	}

	let { listingId, documentType, previousProofId, onresult }: Props = $props();

	let phase = $state<Phase>('idle');
	let message = $state('');
	let client: PersonaClient | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let stopped = false;

	onDestroy(() => {
		stopped = true;
		clearTimeout(timer);
		client?.destroy();
	});

	async function checkResult(attempt: number) {
		if (stopped) return;
		try {
			const proof = await fetchProofStatus(listingId);
			if (proof && proof.id !== previousProofId) {
				const settled = proof.status !== 'submitted' || attempt + 1 >= CHECK_DELAYS_MS.length;
				if (settled) {
					onresult(proof);
					return;
				}
			}
		} catch (error) {
			message = failureOf(error).message;
		}
		if (attempt + 1 < CHECK_DELAYS_MS.length) checkLater(attempt + 1);
		else phase = 'slow';
	}

	function checkLater(attempt: number) {
		phase = 'checking';
		timer = setTimeout(() => {
			void checkResult(attempt);
		}, CHECK_DELAYS_MS[attempt]);
	}

	async function start() {
		if (phase === 'starting') return;
		client?.destroy();
		client = undefined;
		message = '';
		phase = 'starting';
		try {
			const inquiry = await startDocumentCheck(listingId, documentType);
			client = await openIdentityFlow({
				environmentId: getPersonaEnvironmentId(),
				inquiry,
				onComplete: () => {
					checkLater(0);
				},
				onCancel: () => {
					phase = 'idle';
				},
				onError: () => {
					message = 'The document check had a problem. Try again.';
					phase = 'idle';
				}
			});
			phase = 'inprogress';
		} catch (error) {
			message = failureOf(error).message || 'Something went wrong. Try again.';
			phase = 'idle';
		}
	}
</script>

{#if message}<p class="error" role="alert">{message}</p>{/if}

{#if phase === 'checking'}
	<p class="lead" role="status">We are checking your document.</p>
{:else if phase === 'slow'}
	<p class="lead" role="status">This is taking longer than usual.</p>
	<Button
		onclick={() => {
			checkLater(0);
		}}>Check again</Button
	>
{:else if phase === 'inprogress'}
	<p class="lead" role="status">Finish the steps in the window that opened.</p>
	<Button variant="secondary" onclick={() => client?.open()}>Open the window again</Button>
{:else}
	<Button loading={phase === 'starting'} onclick={start}>Check my document</Button>
{/if}

<style>
	.lead {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.error {
		margin: 0;
		color: var(--bg-danger, #b3261e);
		font-size: 14px;
	}
</style>
