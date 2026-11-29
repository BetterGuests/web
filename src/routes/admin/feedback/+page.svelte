<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import {
		feedbackScreenshot,
		listFeedback,
		resolveFeedback,
		type TeamFeedback
	} from '#lib/api/feedback.ts';
	import { Button, Skeleton } from '#lib/brand/index.ts';
	import Segmented from '#lib/brand/components/Segmented.svelte';
	import DashboardPage from '#lib/components/DashboardPage.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import ProfileEmpty from '#lib/components/ProfileEmpty.svelte';
	import { ADMIN_TABS } from '#lib/content/dashboardTabs.ts';
	import { groupByStep } from '#lib/feedback/feedback.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';

	const VIEWS = [
		{ value: 'open', label: 'Open' },
		{ value: 'closed', label: 'Done' }
	];

	let view = $state('open');
	let phase = $state<'loading' | 'ready' | 'error'>('loading');
	let items = $state<TeamFeedback[]>([]);
	let busyId = $state<string | null>(null);
	let zoomed = $state('');
	let zoomOpen = $state(false);
	let latestLoad = 0;
	const pictures = new SvelteMap<string, string>();

	const groups = $derived(groupByStep(items));

	async function loadPictures(found: readonly TeamFeedback[], request: number) {
		for (const item of found) {
			if (!item.hasScreenshot || pictures.has(item.id)) continue;
			try {
				const blob = await feedbackScreenshot(item.id);
				if (request !== latestLoad) return;
				pictures.set(item.id, URL.createObjectURL(blob));
			} catch (error) {
				showToast(toastMessage(error));
				return;
			}
		}
	}

	async function load() {
		const request = ++latestLoad;
		phase = 'loading';
		try {
			const found = await listFeedback(view === 'closed' ? 'closed' : 'open');
			if (request !== latestLoad) return;
			items = found;
			phase = 'ready';
			void loadPictures(found, request);
		} catch {
			if (request === latestLoad) phase = 'error';
		}
	}

	async function markDone(item: TeamFeedback) {
		if (busyId) return;
		busyId = item.id;
		try {
			await resolveFeedback(item.id);
			items = items.filter((open) => open.id !== item.id);
			showToast('Marked done.', { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			busyId = null;
		}
	}

	function zoom(url: string) {
		zoomed = url;
		zoomOpen = true;
	}

	function formatDate(value: string): string {
		return new Date(value).toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit'
		});
	}

	onMount(() => {
		void load();
		return () => {
			latestLoad++;
			for (const url of pictures.values()) URL.revokeObjectURL(url);
		};
	});
</script>

<DashboardPage title="Feedback and bugs" area="Admin" tabs={ADMIN_TABS}>
	<div class="views">
		<Segmented
			options={VIEWS}
			bind:value={view}
			label="Feedback status"
			fullWidth={false}
			onchange={() => void load()}
		/>
	</div>
	{#if phase === 'loading'}
		<div class="bg-state-fill loading" aria-busy="true" aria-label="Loading feedback">
			<Skeleton width="60%" height="22px" radius="6px" />
			<Skeleton width="90%" height="14px" radius="6px" />
			<Skeleton height="160px" radius="14px" />
		</div>
	{:else if phase === 'error'}
		<ProfileEmpty
			image="/icons/guests.png"
			title="We could not load the feedback"
			message="This page is only for the Better Guests team."
			actionLabel="Try again"
			onaction={load}
		/>
	{:else if items.length === 0}
		<ProfileEmpty
			image="/icons/guests.png"
			title={view === 'closed' ? 'Nothing marked done' : 'No open feedback'}
			message="Bugs and ideas sent from the site and the app show up here."
		/>
	{:else}
		{#each groups as group (group.value)}
			<section aria-labelledby="step-{group.value}">
				<h2 id="step-{group.value}">{group.label} <span>{group.items.length}</span></h2>
				<ul class="row">
					{#each group.items as item (item.id)}
						{@const picture = pictures.get(item.id)}
						<li class="card">
							<article>
								<p class="meta">
									{item.kind === 'bug' ? 'Bug' : 'Idea'} · {item.platform === 'ios'
										? 'iPhone'
										: 'Website'}{item.page ? ` · ${item.page}` : ''}
								</p>
								<p class="words">{item.message}</p>
								{#if picture}
									<button
										class="shot"
										type="button"
										aria-label="Enlarge the screenshot from {item.senderName}"
										onclick={() => {
											zoom(picture);
										}}
									>
										<img src={picture} alt="" />
									</button>
								{:else if item.hasScreenshot}
									<Skeleton height="160px" radius="14px" />
								{/if}
								<p class="meta">From {item.senderName} · {formatDate(item.createdAt)}</p>
								<div class="actions">
									{#if item.resolvedAt}
										<p class="meta">Done · {formatDate(item.resolvedAt)}</p>
									{:else}
										<Button
											size="md"
											loading={busyId === item.id}
											disabled={busyId !== null}
											onclick={() => void markDone(item)}
										>
											Mark done
										</Button>
									{/if}
								</div>
							</article>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	{/if}
</DashboardPage>

<Modal bind:open={zoomOpen} title="Screenshot" wide>
	<img class="full" src={zoomed} alt="The attached screenshot" />
</Modal>

<style>
	.views {
		display: flex;
	}
	section {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 19px;
		font-weight: 600;
	}
	h2 span {
		color: var(--bg-ink-3);
		font-variant-numeric: tabular-nums;
	}
	.row {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: min(340px, 88vw);
		gap: 14px;
		margin: 0;
		padding: 4px 2px 12px;
		overflow-x: auto;
		list-style: none;
		scrollbar-width: none;
		scroll-snap-type: x proximity;
	}
	.row::-webkit-scrollbar {
		display: none;
	}
	.card {
		display: flex;
		min-width: 0;
		scroll-snap-align: start;
	}
	article,
	.loading {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 20px;
		border-radius: 22px;
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-rest);
	}
	article {
		flex: 1;
		min-width: 0;
	}
	.loading {
		max-width: 600px;
	}
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 14px;
		overflow-wrap: anywhere;
	}
	.words {
		margin: 0;
		line-height: 1.5;
		overflow-wrap: anywhere;
		white-space: pre-line;
	}
	.shot {
		display: block;
		width: 100%;
		padding: 0;
		overflow: hidden;
		border: 0;
		border-radius: 14px;
		background: var(--bg-sunken);
		cursor: zoom-in;
	}
	.shot:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.shot img {
		display: block;
		width: 100%;
		height: 160px;
		object-fit: contain;
	}
	.full {
		display: block;
		max-width: 100%;
		margin: 0 auto;
	}
	.actions {
		margin-top: auto;
	}
</style>
