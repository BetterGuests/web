<script lang="ts">
	import ProblemScreen from '#lib/components/ProblemScreen.svelte';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getArrivalGuide, saveArrivalGuide } from '#lib/api/stays.ts';
	import { Button, Skeleton, TextField } from '#lib/brand/index.ts';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import PageShell from '#lib/components/PageShell.svelte';
	import { CHECK_IN_WINDOW, CHECK_OUT_WINDOW, timesWithin } from '#lib/stays/houseRules.ts';
	import { US_TIME_ZONES, formatClock } from '#lib/trips/trips.ts';
	import type { ArrivalGuide } from '#lib/trips/types.ts';
	import { showToast, toastMessage } from '#lib/ui/toast.svelte.ts';
	import { toolSheet } from '#lib/ui/toolSheet.ts';

	const sheet = toolSheet();
	const listingId = $derived(sheet?.listingId ?? page.params.listingId ?? '');

	let guide = $state<ArrivalGuide | null>(null);
	let failed = $state(false);
	let saving = $state(false);

	let failure = $state<unknown>(null);

	const timeChoices = (window: Parameters<typeof timesWithin>[0], saved: string) =>
		timesWithin(window, saved).map((value) => ({ value, label: formatClock(value) }));

	async function load() {
		failed = false;
		try {
			guide = await getArrivalGuide(listingId);
		} catch (error) {
			failure = error;
			failed = true;
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!guide || saving) return;
		saving = true;
		try {
			guide = await saveArrivalGuide(listingId, guide);
			showToast('Check-in details saved.', { tone: 'info' });
		} catch (error) {
			showToast(toastMessage(error));
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<PageShell title="Check-in details" narrow>
	{#if failed}
		<ProblemScreen error={failure} onretry={load} />
	{:else if !guide}
		<div class="bg-state-fill" aria-busy="true"><Skeleton height="240px" radius="22px" /></div>
	{:else}
		<p class="meta">
			{guide.listingTitle}. Booked guests see the entry code and Wi-Fi from 48 hours before
			check-in, once free cancellation has ended, until checkout. Check-in times cannot change while
			a guest is staying.
		</p>
		<p class="meta">
			Send these to guests in
			<a href={resolve('/hosting/listings/[listingId]/messages', { listingId })}
				>automatic messages</a
			>.
		</p>
		<form onsubmit={save}>
			<div class="pair">
				<div class="field">
					<span>Check-in from</span>
					<Dropdown
						label="Check-in from"
						placeholder="Choose a time"
						options={timeChoices(CHECK_IN_WINDOW, guide.checkInTime)}
						bind:value={guide.checkInTime}
					/>
				</div>
				<div class="field">
					<span>Checkout by</span>
					<Dropdown
						label="Checkout by"
						placeholder="Choose a time"
						options={timeChoices(CHECK_OUT_WINDOW, guide.checkOutTime)}
						bind:value={guide.checkOutTime}
					/>
				</div>
			</div>
			<div class="field">
				<span>Time zone</span>
				<Dropdown options={US_TIME_ZONES} bind:value={guide.timeZone} label="Time zone" />
			</div>
			<label>
				<span>How to get in</span>
				<textarea bind:value={guide.entryInstructions} rows="5" maxlength="4000" required
				></textarea>
			</label>
			<TextField label="Entry code (optional)" bind:value={guide.entryCode} maxlength={60} />
			<TextField label="Wi-Fi name (optional)" bind:value={guide.wifiName} maxlength={100} />
			<TextField
				label="Wi-Fi password (optional)"
				bind:value={guide.wifiPassword}
				maxlength={100}
			/>
			<label>
				<span>Before they leave (optional)</span>
				<textarea bind:value={guide.checkoutInstructions} rows="3" maxlength="2000"></textarea>
			</label>
			<Button type="submit" fullWidth loading={saving}>Save</Button>
		</form>
	{/if}
</PageShell>

<style>
	.meta {
		margin: 0;
		color: var(--bg-ink-2);
		font-size: 15px;
		line-height: 1.45;
	}
	.meta a {
		color: inherit;
		font-weight: 600;
	}
	form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	label,
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		min-width: 0;
		font-size: 14px;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		padding: 14px 16px;
		border: 0;
		border-radius: var(--bg-radius-input);
		background: var(--bg-sunken);
		color: var(--bg-ink);
		font: inherit;
		font-size: 16px;
	}
	textarea {
		resize: vertical;
	}
	textarea:focus-visible {
		outline: 2px solid var(--bg-focus);
	}
</style>
