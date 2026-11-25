<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';

	interface Props {
		label: string;
		value: number;
		size?: number;
		disabled?: boolean;
	}

	let { label, value = $bindable(), size = 28, disabled = false }: Props = $props();

	const name = $props.id();
</script>

<fieldset class="input" {disabled}>
	<legend>{label}</legend>
	<div class="choices">
		{#each [1, 2, 3, 4, 5] as score (score)}
			<label class:on={score <= value}>
				<input type="radio" {name} value={score} bind:group={value} />
				<Icon name="star" {size} filled={score <= value} />
				<span class="hidden">{score} out of 5</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	.input {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend {
		float: left;
		padding: 0;
		font-size: 15px;
	}
	.choices {
		display: flex;
	}
	label {
		display: inline-flex;
		padding: 6px 3px;
		color: var(--bg-ink-3);
		cursor: pointer;
	}
	label.on {
		color: var(--bg-ink);
	}
	label:focus-within {
		border-radius: 8px;
		outline: 2px solid var(--bg-focus);
	}
	input,
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
