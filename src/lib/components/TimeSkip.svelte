<script lang="ts">
	import { page } from '$app/state';
	import { useClerkContext } from 'svelte-clerk/client';
	import { skipTime, timeSkipStages } from '#lib/api/timeSkip.ts';
	import { adminState, refreshAdmin } from '#lib/auth/adminState.svelte.ts';
	import { Button } from '#lib/brand/index.ts';
	import Modal from '#lib/components/Modal.svelte';
	import { bookingIdIn, type TIME_SKIP_STAGES, type TimeSkipStage } from '#lib/testing/timeSkip.ts';
	import { toastMessage } from '#lib/ui/toast.svelte.ts';

	const ctx = useClerkContext();
	const bookingId = $derived(bookingIdIn(page.url.pathname));
	let found = $state<{ bookingId: string; stages: (typeof TIME_SKIP_STAGES)[number][] }>({
		bookingId: '',
		stages: []
	});
	let open = $state(false);
	let busy = $state<TimeSkipStage | null>(null);
	let problem = $state('');

	const stages = $derived(found.bookingId === bookingId ? found.stages : []);

	$effect(() => {
		if (bookingId) void refreshAdmin(ctx.auth.userId);
	});

	$effect(() => {
		const id = bookingId;
		if (!id || !adminState.admin) return;
		void load(id);
	});

	async function load(id: string) {
		try {
			found = { bookingId: id, stages: await timeSkipStages(id) };
		} catch {
			found = { bookingId: id, stages: [] };
		}
	}

	function show() {
		problem = '';
		open = true;
		void load(bookingId);
	}

	async function skip(stage: TimeSkipStage) {
		if (busy) return;
		busy = stage;
		problem = '';
		try {
			await skipTime(bookingId, stage);
			window.location.reload();
		} catch (error) {
			problem = toastMessage(error);
			busy = null;
		}
	}
</script>

{#if adminState.admin && stages.length > 0}
	<button class="skip" type="button" onclick={show}>Skip ahead</button>
	<Modal bind:open title="Skip this test booking ahead" narrow small>
		<div class="sheet">
			<p>This moves the booking's dates so the next step opens now.</p>
			{#each stages as stage (stage.value)}
				<div class="stage">
					<Button
						variant="secondary"
						fullWidth
						loading={busy === stage.value}
						disabled={busy !== null}
						onclick={() => void skip(stage.value)}
					>
						{stage.label}
					</Button>
					<p class="detail">{stage.detail}</p>
				</div>
			{/each}
			{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
		</div>
	</Modal>
{/if}

<style>
	.skip {
		position: fixed;
		bottom: 20px;
		left: 16px;
		z-index: 45;
		min-height: 44px;
		padding: 0 18px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-accent);
		box-shadow: var(--bg-shadow-floating);
		color: #ffffff;
		font-family: var(--bg-sans);
		font-size: 15px;
		font-weight: 600;
		cursor: pointer;
		user-select: none;
	}
	.skip:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 3px;
	}
	@media (max-width: 720px) {
		.skip {
			bottom: calc(96px + env(safe-area-inset-bottom));
		}
	}
	.sheet {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	p {
		margin: 0;
		line-height: 1.5;
	}
	.detail {
		margin-top: 4px;
		color: var(--bg-ink-2);
		font-size: 13px;
		text-align: center;
	}
	.problem {
		color: var(--bg-error);
		font-size: 14px;
	}
</style>
