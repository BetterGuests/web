<script lang="ts">
	interface Props {
		flowing: boolean;
	}

	let { flowing }: Props = $props();
	const filterId = $props.id();
</script>

<svg class="defs" width="0" height="0" aria-hidden="true">
	<filter
		id={filterId}
		x="-20%"
		y="-20%"
		width="140%"
		height="140%"
		color-interpolation-filters="sRGB"
	>
		<feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
		<feColorMatrix in="blur" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10" />
	</filter>
</svg>
<span
	class="goo"
	class:flowing
	style:filter={flowing ? `url(#${filterId})` : null}
	aria-hidden="true"
>
	<span class="blob bar"></span>
	<span class="blob panel"></span>
</span>

<style>
	.defs {
		position: absolute;
	}
	.goo {
		position: absolute;
		inset: 0;
		z-index: -1;
	}
	.blob {
		position: absolute;
		right: var(--morph-right, 0px);
		left: var(--morph-left, 0px);
		border-radius: var(--morph-radius, 28px);
		background: var(--bg-card);
	}
	.goo:not(.flowing) .blob {
		box-shadow:
			0 0 0 1px var(--bg-hairline),
			0 24px 48px -16px rgba(0, 0, 0, 0.3);
	}
	.bar {
		top: 0;
		height: 56px;
	}
	.panel {
		top: calc(var(--morph-split, 1) * (56px + var(--search-gap, 12px)));
		bottom: var(--morph-bottom, 0px);
	}
	@media (prefers-reduced-motion: no-preference) {
		.blob {
			transition: box-shadow 200ms var(--ease-out);
		}
	}
</style>
