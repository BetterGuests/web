<script lang="ts">
	import { Button } from '#lib/brand/index.ts';
	import chatgptIcon from '#lib/assets/chatgpt.png';
	import claudeIcon from '#lib/assets/claude.png';
	import geminiIcon from '#lib/assets/gemini.png';
	import grokIcon from '#lib/assets/grok.png';
	import museIcon from '#lib/assets/muse.png';
	import AppLinkButton from '#lib/components/AppLinkButton.svelte';
	import ErrorToast from '#lib/components/ErrorToast.svelte';
	import {
		ASSISTANTS,
		LISTING_PROMPT,
		assistantUrl,
		parseAiListing,
		type AiListingFields,
		type Assistant
	} from '#lib/stays/aiListing.ts';

	interface Props {
		onfill: (fields: AiListingFields) => void;
	}

	let { onfill }: Props = $props();

	let picking = $state(false);
	let skipped = $state(false);
	let opened = $state(false);
	let pasted = $state('');
	let problem = $state('');
	let copied = $state(false);

	const ICONS: Record<Assistant, string> = {
		claude: claudeIcon,
		chatgpt: chatgptIcon,
		gemini: geminiIcon,
		grok: grokIcon,
		muse: museIcon
	};

	function start() {
		opened = true;
		copied = false;
		navigator.clipboard.writeText(LISTING_PROMPT).then(
			() => (copied = true),
			() => (copied = false)
		);
	}

	function fill() {
		const fields = parseAiListing(pasted);
		if (!fields) {
			problem = 'Paste the whole reply, from BETTERGUESTS LISTING to END LISTING.';
			return;
		}
		problem = '';
		pasted = '';
		opened = false;
		onfill(fields);
	}
</script>

{#if !skipped}
	<section class="ai" aria-labelledby="ai-heading">
		<h2 id="ai-heading">Write it with AI</h2>
		<p class="lede">
			It asks a few questions, writes your title and description, then you paste the reply here.
		</p>
		{#if picking}
			<div class="apps">
				{#each ASSISTANTS as app (app.id)}
					<AppLinkButton href={assistantUrl(app.id)} icon={ICONS[app.id]} onclick={start}>
						{app.name}
					</AppLinkButton>
				{/each}
			</div>
			{#if copied}
				<p class="lede" role="status">
					The questions are copied too. If the chat box is empty, paste them in.
				</p>
			{/if}
		{:else}
			<div class="choices">
				<button type="button" class="setup" onclick={() => (picking = true)}>
					<span class="stack" aria-hidden="true">
						{#each ASSISTANTS as app, index (app.id)}
							<img
								src={ICONS[app.id]}
								alt=""
								width="28"
								height="28"
								style:z-index={ASSISTANTS.length - index}
							/>
						{/each}
					</span>
					Set up with AI
				</button>
				<Button variant="ghost" size="md" onclick={() => (skipped = true)}>Skip</Button>
			</div>
		{/if}
		{#if opened || pasted}
			<label class="paste">
				<span>Paste the reply</span>
				<textarea
					rows="5"
					placeholder="BETTERGUESTS LISTING …"
					aria-invalid={problem ? 'true' : undefined}
					bind:value={pasted}
					oninput={() => (problem = '')}></textarea>
			</label>
			<ErrorToast message={problem} />
			<Button variant="secondary" size="md" disabled={pasted.trim() === ''} onclick={fill}>
				Fill my listing
			</Button>
		{/if}
	</section>
{/if}

<style>
	.ai {
		display: flex;
		flex-direction: column;
		gap: 12px;
		align-items: center;
		width: 100%;
		margin-top: 28px;
		text-align: center;
		padding-top: 24px;
		border-top: 1px solid var(--bg-secondary-border);
	}
	h2 {
		margin: 0;
		font-size: 18px;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	.lede {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		line-height: 1.45;
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}
	.apps {
		width: 100%;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(108px, 1fr));
		gap: 8px;
		height: fit-content;
	}
	.setup {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-height: 48px;
		padding: 0 20px 0 14px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
		transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
	}
	.setup:hover {
		background: var(--bg-clear);
	}
	.setup:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.stack {
		display: inline-flex;
	}
	.stack img {
		position: relative;
		border-radius: 22%;
		background: #fff;
		box-shadow:
			0 0 0 2px var(--bg-sunken),
			0 4px 10px rgba(0, 0, 0, 0.18);
		transition: margin var(--bg-hover-time) var(--bg-hover-ease);
	}
	.stack img + img {
		margin-left: -8px;
	}
	.setup:hover .stack img + img,
	.setup:focus-visible .stack img + img {
		margin-left: -2px;
	}
	@media (prefers-reduced-motion: reduce) {
		.stack img {
			transition: none;
		}
	}
	.paste {
		align-self: stretch;
		text-align: left;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 14px;
		font-weight: 500;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 12px 14px;
		border: 1px solid var(--bg-secondary-border);
		border-radius: 14px;
		background: var(--bg-ground);
		color: var(--bg-ink);
		font: inherit;
		font-weight: 400;
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
</style>
