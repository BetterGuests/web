<script lang="ts">
	import { CheckMark } from '#lib/brand/index.ts';
	import HostIcon from '#lib/components/HostIcon.svelte';
	import { isHostIconName } from '#lib/content/hostIcons.ts';
	import { iconMotion } from '#lib/stays/iconMotion.ts';

	interface Props {
		legend: string;
		name: string;
		options: readonly { readonly value: string; readonly label: string }[];
		value: string;
	}

	let { legend, name, options, value = $bindable() }: Props = $props();

	const STAGGER_MS = 45;

	let picked = $state<string | null>(null);
</script>

<fieldset>
	<legend>{legend}</legend>
	<div class="tiles">
		{#each options as option, index (option.value)}
			<label class="tile" style:--icon-delay={`${index * STAGGER_MS}ms`}>
				<input
					type="radio"
					{name}
					value={option.value}
					bind:group={value}
					onchange={() => {
						picked = option.value;
					}}
				/>
				{#if isHostIconName(option.value)}<HostIcon
						name={option.value}
						size={40}
						motion={iconMotion(option.value, picked)}
					/>{/if}
				<span>{option.label}</span>
				<span class="tick" class:shown={value === option.value}>
					<CheckMark checked={value === option.value} />
				</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		margin-bottom: 8px;
		padding: 0;
		color: var(--bg-ink-2);
		font-size: 13px;
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
		min-width: 0;
		padding: 16px 44px 16px 16px;
		border-radius: var(--bg-radius-card);
		corner-shape: var(--bg-corner);
		background: var(--bg-card);
		box-shadow: inset 0 0 0 1px var(--bg-hairline);
		color: var(--bg-ink);
		font-size: 15px;
		font-weight: 500;
		line-height: 1.25;
		cursor: pointer;
	}
	.tile:has(input:checked) {
		box-shadow: inset 0 0 0 2px var(--bg-ink);
	}
	.tile:has(input:focus-visible) {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	.tick {
		position: absolute;
		top: 12px;
		right: 12px;
		opacity: 0;
	}
	.tick.shown {
		opacity: 1;
	}
	input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	@media (min-width: 721px) {
		.tiles {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@media (prefers-reduced-motion: no-preference) {
		.tick {
			transition: opacity 100ms var(--bg-hover-ease);
		}
		.tile {
			transition: scale var(--spring-bouncy-time) var(--spring-bouncy);
		}
		.tile:active {
			scale: 0.96;
			transition-duration: 80ms;
		}
	}
</style>
