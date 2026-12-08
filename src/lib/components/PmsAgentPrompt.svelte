<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/brand/index.ts';
	import { agentPrompt } from '#lib/content/pmsAgentPrompt.ts';
	import type { PmsProvider } from '#lib/content/pmsProviders.ts';
	import { showToast } from '#lib/ui/toast.svelte.ts';

	interface Props {
		provider?: PmsProvider | null;
		flat?: boolean;
	}

	let { provider = null, flat = false }: Props = $props();

	const prompt = $derived(agentPrompt(provider, page.url.origin));

	async function copy() {
		try {
			await navigator.clipboard.writeText(prompt);
			showToast('Prompt copied. Paste it into your agent.', { tone: 'info', check: true });
		} catch {
			showToast('Could not copy. Open the prompt below and copy it.');
		}
	}
</script>

<section class="agent" class:flat aria-label="Set up with an AI agent">
	<div class="head">
		<strong>Let your AI agent do it</strong>
		<p>Paste this prompt into Claude, ChatGPT or your browser agent. You approve each sign in.</p>
	</div>
	<Button variant="secondary" size="sm" onclick={copy}>Copy prompt</Button>
	<details class="read">
		<summary>Read the prompt</summary>
		<pre>{prompt}</pre>
	</details>
</section>

<style>
	.agent {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		gap: 12px 16px;
		box-sizing: border-box;
		width: 100%;
		padding: var(--bg-card-pad);
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-sunken);
	}
	.flat {
		padding: 0;
		background: none;
	}
	.head {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	strong {
		color: var(--bg-ink);
		font-size: 16px;
		font-weight: 600;
		line-height: 1.4;
	}
	p {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
		text-wrap: pretty;
	}
	.read {
		grid-column: 1 / -1;
		min-width: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
	}
	summary {
		cursor: pointer;
		width: fit-content;
	}
	pre {
		margin: 8px 0 0;
		padding: 12px;
		border-radius: 12px;
		background: var(--bg-card);
		color: var(--bg-ink);
		font: 13px/1.5 var(--bg-mono, ui-monospace, monospace);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		max-height: 240px;
		overflow: auto;
	}
	@media (max-width: 480px) {
		.agent {
			grid-template-columns: 1fr;
		}
	}
</style>
