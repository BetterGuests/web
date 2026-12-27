<script lang="ts">
	import RangeCalendar from '#lib/components/RangeCalendar.svelte';
	import { isUnavailable, type BookedRange } from '#lib/stays/availability.ts';
	import { NO_RULES, type StayRules } from '#lib/stays/stayRules.ts';
	import type { GuestKey, Guests } from '#lib/stays/types.ts';
	import { popoverSpot, type Spot } from '#lib/ui/popoverPlacement.ts';

	interface Props {
		start?: Date | null;
		end?: Date | null;
		guests?: Guests;
		maxGuests: number;
		petsAllowed?: boolean;
		booked?: readonly BookedRange[];
		rules?: StayRules;
	}

	interface GuestKind {
		key: GuestKey;
		label: string;
		hint: string;
		min: number;
	}

	let {
		start = $bindable(null),
		end = $bindable(null),
		guests = $bindable({ adults: 1, children: 0, infants: 0, pets: 0 }),
		maxGuests,
		petsAllowed = false,
		booked = [],
		rules = NO_RULES
	}: Props = $props();

	const MS_PER_DAY = 86400000;

	const KINDS: GuestKind[] = [
		{ key: 'adults', label: 'Adults', hint: 'Age 13+', min: 1 },
		{ key: 'children', label: 'Children', hint: 'Ages 2–12', min: 0 },
		{ key: 'infants', label: 'Infants', hint: 'Under 2', min: 0 },
		{ key: 'pets', label: 'Pets', hint: 'Bringing a service animal?', min: 0 }
	];

	const CALENDAR_LIFT = 8;
	const GUESTS_OVERLAP = 4;

	let open = $state<'dates' | 'guests' | null>(null);
	let host = $state<HTMLDivElement>();
	let popover = $state<HTMLDivElement>();
	let spot = $state.raw<(Spot & { anchorWidth: number }) | null>(null);
	let startText = $state('');
	let endText = $state('');

	const nights = $derived(
		start && end ? Math.round((end.getTime() - start.getTime()) / MS_PER_DAY) : 0
	);
	const headline = $derived(
		nights
			? `${nights} night${nights === 1 ? '' : 's'}`
			: start
				? 'Select checkout'
				: 'Select dates'
	);
	const rangeText = $derived(
		start ? `${formatLong(start)}${end ? ` - ${formatLong(end)}` : ''}` : ''
	);
	const guestCount = $derived(guests.adults + guests.children);
	const guestText = $derived(
		`${guestCount} guest${guestCount === 1 ? '' : 's'}` +
			(guests.infants ? `, ${guests.infants} infant${guests.infants === 1 ? '' : 's'}` : '') +
			(guests.pets ? `, ${guests.pets} pet${guests.pets === 1 ? '' : 's'}` : '')
	);
	const activeField = $derived(start && !end ? 'end' : 'start');
	const guestNote = $derived(
		`Max ${maxGuests} guests, not counting infants.` + (petsAllowed ? '' : ' No pets.')
	);

	$effect(() => {
		startText = start ? formatShort(start) : '';
		endText = end ? formatShort(end) : '';
	});

	function formatShort(date: Date) {
		return `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}/${date.getFullYear()}`;
	}

	function formatLong(date: Date) {
		return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
	}

	function parseShort(text: string) {
		const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
		if (!match) return null;
		const [, month, day, year] = match;
		const date = new Date(Number(year), Number(month) - 1, Number(day));
		return Number.isNaN(date.getTime()) ? null : date;
	}

	function endsStay(first: Date, last: Date) {
		return last > first && !isUnavailable(last, { start: first, end: null }, booked, rules);
	}

	function commitStart() {
		const date = parseShort(startText);
		if (!date || isUnavailable(date, { start: null, end: null }, booked, rules)) {
			startText = start ? formatShort(start) : '';
			return;
		}
		start = date;
		if (end && !endsStay(date, end)) end = null;
	}

	function focusCheckoutOnEnter(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		commitStart();
		event.currentTarget.closest('.editor')?.querySelectorAll('input')[1]?.focus();
	}

	function commitEnd() {
		const date = parseShort(endText);
		if (!date || !start || !endsStay(start, date)) {
			endText = end ? formatShort(end) : '';
			return;
		}
		end = date;
	}

	function clearStart() {
		start = null;
		end = null;
	}

	function clearEnd() {
		end = null;
	}

	function step(key: GuestKey, delta: number) {
		const min = KINDS.find((item) => item.key === key)?.min ?? 0;
		const next = guests[key] + delta;
		if (next < min) return;
		if (key === 'pets' && !petsAllowed) return;
		if ((key === 'adults' || key === 'children') && guestCount + delta > maxGuests) return;
		guests[key] = next;
	}

	function canAdd(key: GuestKey) {
		if (key === 'pets') return petsAllowed;
		if (key === 'adults' || key === 'children') return guestCount < maxGuests;
		return true;
	}

	function placePopover() {
		if (!host || !popover) return;
		const field = host.getBoundingClientRect();
		const top = open === 'dates' ? field.top - CALENDAR_LIFT : field.bottom - GUESTS_OVERLAP;
		const size = { width: popover.offsetWidth, height: popover.offsetHeight };
		const viewport = {
			width: document.documentElement.clientWidth,
			height: window.innerHeight
		};
		spot = {
			...popoverSpot({ top, right: field.right }, size, viewport),
			anchorWidth: field.width
		};
	}

	$effect(() => {
		if (!popover) return;
		const observer = new ResizeObserver(placePopover);
		observer.observe(popover);
		if (host) observer.observe(host);
		const options = { capture: true, passive: true };
		window.addEventListener('scroll', placePopover, options);
		window.addEventListener('resize', placePopover);
		placePopover();
		return () => {
			observer.disconnect();
			window.removeEventListener('scroll', placePopover, options);
			window.removeEventListener('resize', placePopover);
		};
	});

	export function openDates() {
		open = 'dates';
	}

	function closeOnOutsideClick(event: PointerEvent) {
		const target = event.target;
		if (!(target instanceof Element) || !target.isConnected) return;
		if (!target.closest('[data-booking-fields]')) open = null;
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape') open = null;
	}
</script>

<svelte:window onpointerdown={closeOnOutsideClick} onkeydown={closeOnEscape} />

<div class="fields" data-booking-fields bind:this={host}>
	<input type="hidden" name="start" value={start ? start.toISOString().slice(0, 10) : ''} />
	<input type="hidden" name="end" value={end ? end.toISOString().slice(0, 10) : ''} />
	<input type="hidden" name="guests" value={guestCount} />
	<input type="hidden" name="infants" value={guests.infants} />
	<input type="hidden" name="pets" value={guests.pets} />

	<div class="box">
		<div class="dates">
			<button type="button" class="date" onclick={openDates}>
				<span class="label">Check-in</span>
				<span class="value">{start ? formatShort(start) : 'Add date'}</span>
			</button>
			<button type="button" class="date divided" onclick={openDates}>
				<span class="label">Checkout</span>
				<span class="value">{end ? formatShort(end) : 'Add date'}</span>
			</button>
		</div>
		<button
			type="button"
			class="guest-field"
			aria-expanded={open === 'guests'}
			onclick={() => (open = open === 'guests' ? null : 'guests')}
		>
			<span class="text">
				<span class="label">Guests</span>
				<span class="value">{guestText}</span>
			</span>
			<svg
				class="chevron"
				class:up={open === 'guests'}
				width="22"
				height="22"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg
			>
		</button>
	</div>

	{#if open === 'dates'}
		<div
			class="popover calendar"
			role="dialog"
			aria-label="Choose dates"
			bind:this={popover}
			style:top="{spot?.top}px"
			style:left="{spot?.left}px"
		>
			<div class="cal-head">
				<div class="cal-title">
					<span class="headline">{headline}</span>
					{#if rangeText}<span class="range">{rangeText}</span>{/if}
				</div>
				<div class="editor">
					<label class="edit" class:active={activeField === 'start'}>
						<span class="label">Check-in</span>
						<input
							inputmode="numeric"
							placeholder="MM/DD/YYYY"
							bind:value={startText}
							onchange={commitStart}
							onkeydown={focusCheckoutOnEnter}
						/>
						{#if start}
							<button type="button" class="clear" aria-label="Clear check-in" onclick={clearStart}>
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg
								>
							</button>
						{/if}
					</label>
					<label class="edit" class:active={activeField === 'end'}>
						<span class="label">Checkout</span>
						<input
							inputmode="numeric"
							placeholder="MM/DD/YYYY"
							bind:value={endText}
							onchange={commitEnd}
						/>
						{#if end}
							<button type="button" class="clear" aria-label="Clear checkout" onclick={clearEnd}>
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg
								>
							</button>
						{/if}
					</label>
				</div>
			</div>
			<RangeCalendar bind:start bind:end {booked} {rules} />
			<div class="foot">
				<button type="button" class="link" onclick={clearStart}>Clear dates</button>
				<button type="button" class="close" onclick={() => (open = null)}>Close</button>
			</div>
		</div>
	{:else if open === 'guests'}
		<div
			class="popover guests"
			role="dialog"
			aria-label="Choose guests"
			bind:this={popover}
			style:top="{spot?.top}px"
			style:left="{spot?.left}px"
			style:width="{spot?.anchorWidth}px"
		>
			<ul class="people">
				{#each KINDS as kind (kind.key)}
					<li class="person">
						<div class="person-text">
							<span class="person-label">{kind.label}</span>
							<span class="person-hint">{kind.hint}</span>
						</div>
						<div class="stepper">
							<button
								type="button"
								class="round"
								aria-label={`Fewer ${kind.label.toLowerCase()}`}
								disabled={guests[kind.key] <= kind.min}
								onclick={() => {
									step(kind.key, -1);
								}}
							>
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									aria-hidden="true"><path d="M5 12h14" /></svg
								>
							</button>
							{#key guests[kind.key]}
								<span class="count" aria-live="polite">{guests[kind.key]}</span>
							{/key}
							<button
								type="button"
								class="round"
								aria-label={`More ${kind.label.toLowerCase()}`}
								disabled={!canAdd(kind.key)}
								onclick={() => {
									step(kind.key, 1);
								}}
							>
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg
								>
							</button>
						</div>
					</li>
				{/each}
			</ul>
			<p class="note">{guestNote}</p>
			<div class="foot">
				<button type="button" class="link" onclick={() => (open = null)}>Close</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.box {
		overflow: hidden;
		border: 1px solid var(--bg-ink);
		border-radius: 16px;
		background: var(--bg-card);
	}
	.dates {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-bottom: 1px solid var(--bg-ink);
	}
	.date,
	.guest-field {
		display: flex;
		flex-direction: column;
		gap: 2px;
		box-sizing: border-box;
		padding: 12px 16px;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.date.divided {
		border-left: 1px solid var(--bg-ink);
	}
	.guest-field {
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		width: 100%;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.label {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	.value {
		font-size: 15px;
	}
	.chevron {
		transition: rotate var(--bg-hover-time) var(--bg-hover-ease);
	}
	.chevron.up {
		rotate: 180deg;
	}

	.popover {
		position: fixed;
		z-index: 30;
		box-sizing: border-box;
		max-height: calc(100dvh - 32px);
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 24px;
		border-radius: 24px;
		background: var(--bg-card);
		box-shadow:
			0 0 0 1px rgba(0, 0, 0, 0.04),
			0 8px 28px rgba(0, 0, 0, 0.2);
		color: var(--bg-ink);
	}
	.popover.calendar {
		display: flex;
		flex-direction: column;
		gap: 24px;
		width: 660px;
		max-width: calc(100vw - 32px);
	}
	.popover.guests {
		padding: 8px 20px 12px;
	}

	.cal-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}
	.cal-title {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.headline {
		font-size: 24px;
		font-weight: 600;
	}
	.range {
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.editor {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		width: 320px;
		max-width: 100%;
		border: 1px solid var(--bg-hairline);
		border-radius: 14px;
	}
	.edit {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 10px 14px;
		border-radius: 14px;
	}
	.edit.active {
		outline: 2px solid var(--bg-ink);
		outline-offset: -2px;
	}
	.edit input {
		width: 100%;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		outline: 0;
	}
	.clear {
		position: absolute;
		top: 50%;
		right: 8px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--bg-ink);
		cursor: pointer;
		translate: 0 -50%;
	}

	.foot {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 8px;
	}
	.link {
		height: 44px;
		padding: 0 16px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	.close {
		height: 48px;
		padding: 0 26px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-ink);
		color: var(--bg-ground);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}

	.people {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.person {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 0;
		border-bottom: 1px solid var(--bg-hairline);
	}
	.person-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.person-label {
		font-size: 16px;
		font-weight: 600;
	}
	.person-hint {
		color: var(--bg-ink-2);
		font-size: 15px;
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.count {
		width: 24px;
		text-align: center;
	}
	.round {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: 50%;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
	}
	.round:disabled {
		cursor: not-allowed;
		opacity: 0.4;
	}
	.note {
		margin: 16px 0 0;
		font-size: 15px;
		line-height: 1.4;
	}

	button:focus-visible,
	.edit input:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.popover {
			transform-origin: 100% 0;
			animation: bg-panel-in var(--spring-smooth-time) var(--spring-smooth) both;
		}
		.count {
			display: inline-block;
			animation: bg-bump var(--spring-bouncy-time) var(--spring-bouncy) both;
		}
		.round:active:not(:disabled) {
			transform: scale(0.88);
		}
		.round {
			transition: transform var(--spring-bouncy-time) var(--spring-bouncy);
		}
	}

	.date,
	.guest-field,
	.link,
	.close,
	.clear,
	.edit {
		transition:
			background-color 220ms var(--ease-out),
			border-color 220ms var(--ease-out),
			color 220ms var(--ease-out),
			box-shadow 220ms var(--ease-out);
	}
	@media (hover: hover) {
		.date:hover,
		.guest-field:hover {
			background: var(--bg-sunken);
		}
		.edit:hover:not(.active) {
			background: var(--bg-sunken);
		}
		.link:hover,
		.clear:hover {
			background: var(--bg-sunken);
		}
		.close:hover {
			background: color-mix(in srgb, var(--bg-ink) 82%, var(--bg-ground));
		}
		.round:hover:not(:disabled) {
			background: color-mix(in srgb, var(--bg-ink) 14%, var(--bg-sunken));
		}
	}
	.round {
		transition:
			transform var(--spring-bouncy-time) var(--spring-bouncy),
			background-color 220ms var(--ease-out);
	}
</style>
