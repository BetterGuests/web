<script lang="ts">
	import { shareInterest } from '#lib/api/emailPreferences.ts';
	import Icon from '#lib/components/Icon.svelte';
	import { recordSearch } from '#lib/stays/recentSearches.ts';
	import SearchPanel from '#lib/components/SearchPanel.svelte';
	import type { Search, SearchPanel as PanelName } from '#lib/stays/types.ts';

	interface Props {
		search: Search;
		element?: HTMLDivElement;
		showPanel?: boolean;
	}

	let { search, element = $bindable(), showPanel = true }: Props = $props();

	let fieldNodes = $state<Partial<Record<PanelName, HTMLElement>>>({});
	let slider = $state({ left: 0, width: 0, visible: false, travel: false });
	let lastOpen: PanelName | null = null;
	let whereInput = $state<HTMLInputElement>();
	const formId = $props.id();

	function clearWhere() {
		search.state.where = '';
		search.openPanel('where');
		whereInput?.focus();
	}

	$effect(() => {
		const open = search.state.open;
		const node = open ? fieldNodes[open] : undefined;
		if (!open || !node) {
			slider.visible = false;
			lastOpen = null;
			return;
		}
		slider = {
			left: node.offsetLeft,
			width: node.offsetWidth,
			visible: true,
			travel: lastOpen !== null
		};
		lastOpen = open;
	});
</script>

<div class="host" data-search-host bind:this={element}>
	<form
		id={formId}
		class="xbar"
		role="search"
		method="GET"
		action="/map"
		onsubmit={() => {
			recordSearch({ where: search.state.where, when: search.whenText });
			void shareInterest({ place: search.state.where });
		}}
	>
		<span
			class="slider"
			class:visible={slider.visible}
			class:travel={slider.travel}
			style:left="{slider.left}px"
			style:width="{slider.width}px"
			aria-hidden="true"
		></span>
		<input type="hidden" name="dates" value={search.whenText} />
		<input type="hidden" name="guests" value={search.whoText} />
		<label class="xfield" class:active={search.state.open === 'where'} bind:this={fieldNodes.where}>
			<span>Where</span>
			<input
				name="where"
				placeholder="Search destinations"
				autocomplete="off"
				bind:value={search.state.where}
				bind:this={whereInput}
				onfocus={() => {
					search.openPanel('where');
				}}
				oninput={() => {
					search.openPanel('where');
				}}
			/>
			{#if search.state.where}
				<button type="button" class="xclear" aria-label="Clear destination" onclick={clearWhere}>
					<Icon name="close" size={14} />
				</button>
			{/if}
		</label>
		<button
			type="button"
			class="xfield"
			class:active={search.state.open === 'when'}
			bind:this={fieldNodes.when}
			onclick={() => {
				search.openPanel('when');
			}}
		>
			<span>When</span>
			<span class="xvalue" class:empty={!search.whenText}>{search.whenText || 'Add dates'}</span>
		</button>
		<button
			type="button"
			class="xfield"
			class:active={search.state.open === 'who'}
			bind:this={fieldNodes.who}
			onclick={() => {
				search.openPanel('who');
			}}
		>
			<span>Who</span>
			<span class="xvalue" class:empty={!search.whoText}>{search.whoText || 'Add guests'}</span>
		</button>
		<button class="leather xsearch" type="submit">
			<span class="mag"><Icon name="search" size="lh" /></span>
			Search
		</button>
	</form>
	{#if showPanel}
		<SearchPanel {search} {formId} />
	{/if}
</div>

<style>
	.host {
		position: relative;
		width: 100%;
		max-width: 760px;
		margin: 0 auto;
	}
	.xbar {
		position: relative;
		display: flex;
		align-items: stretch;
		box-sizing: border-box;
		width: 100%;
		height: 68px;
		padding: 6px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-sunken);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
	}
	.xfield {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-width: 0;
		padding: 0 28px;
		border: 0;
		border-radius: var(--bg-radius-pill);
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.xfield > span:first-child {
		font-size: 12px;
		font-weight: 600;
	}
	.xfield input {
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--bg-ink);
		font: inherit;
		font-size: 15px;
		outline: 0;
	}
	.xfield input::placeholder,
	.xvalue.empty {
		color: var(--bg-ink-2);
	}
	.xvalue {
		overflow: hidden;
		font-size: 15px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.slider {
		position: absolute;
		top: 6px;
		bottom: 6px;
		border-radius: var(--bg-radius-pill);
		background: var(--bg-card);
		box-shadow: var(--bg-shadow-raised);
		opacity: 0;
		pointer-events: none;
		scale: 0.92;
	}
	.slider.visible {
		opacity: 1;
		scale: 1;
	}
	.xfield {
		position: relative;
		z-index: 1;
	}
	.xclear {
		position: absolute;
		top: 50%;
		right: 14px;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--bg-sunken);
		color: var(--bg-ink);
		cursor: pointer;
		translate: 0 -50%;
	}
	.xclear:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.xclear:hover {
			background: color-mix(in srgb, var(--bg-ink) 14%, var(--bg-sunken));
		}
	}
	.xsearch {
		display: flex;
		align-items: center;
		align-self: stretch;
		gap: 8px;
	}
	.leather.xsearch {
		color: #ffffff;
		margin-left: 6px;
		padding: 0 26px;
	}
	.xfield:focus-visible,
	.xsearch:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}

	@media (max-width: 720px) {
		.xbar {
			flex-direction: column;
			height: auto;
			border-radius: var(--bg-radius-card);
		}
		.xfield {
			padding: 12px 20px;
		}
		.leather.xsearch {
			justify-content: center;
			margin: 6px 0 0;
			padding: 14px 26px;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.slider {
			transition:
				opacity 200ms var(--ease-out),
				scale var(--spring-smooth-time) var(--spring-smooth);
		}
		.slider.travel {
			transition:
				left var(--spring-smooth-time) var(--spring-smooth),
				width var(--spring-smooth-time) var(--spring-smooth),
				opacity 200ms var(--ease-out),
				scale var(--spring-smooth-time) var(--spring-smooth);
		}
		.leather.xsearch {
			transition: transform var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.leather.xsearch:active {
			transform: scale(0.95, 0.9);
			transition-duration: 90ms;
			transition-timing-function: ease-out;
		}
		.mag {
			display: inline-flex;
		}
		.xsearch:hover .mag {
			animation: bg-boop var(--spring-wobbly-time) var(--spring-wobbly) both;
		}
	}
	@media (max-width: 720px) {
		.slider {
			display: none;
		}
		.xfield.active {
			background: var(--bg-card);
			box-shadow: var(--bg-shadow-raised);
		}
	}

	.xfield {
		transition:
			background-color 220ms var(--ease-out),
			border-color 220ms var(--ease-out),
			color 220ms var(--ease-out),
			box-shadow 220ms var(--ease-out);
	}
	@media (hover: hover) {
		.xfield:not(.active):hover {
			background: color-mix(in srgb, var(--bg-ink) 7%, transparent);
		}
	}
</style>
