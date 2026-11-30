<script lang="ts">
	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();
</script>

<span class="burger" class:open aria-hidden="true">
	<span class="bar top"></span>
	<span class="bar mid"></span>
	<span class="bar bottom"></span>
</span>

<style>
	.burger {
		--size: 1lh;
		--bar: 2px;
		--inset: 3px;
		--center: calc(var(--size) / 2 - var(--bar) / 2);
		--travel: calc(var(--center) - var(--inset));
		position: relative;
		display: block;
		width: var(--size);
		height: var(--size);
		font-size: 17px;
	}
	.bar {
		position: absolute;
		left: 0;
		display: block;
		width: 100%;
		height: var(--bar);
		border-radius: var(--bg-radius-pill);
		background: currentColor;
	}
	.top {
		top: var(--inset);
	}
	.mid {
		top: var(--center);
	}
	.bottom {
		top: calc(var(--size) - var(--bar) - var(--inset));
	}
	.open .top {
		transform: translateY(var(--travel)) rotate(45deg);
	}
	.open .mid {
		opacity: 0;
		transform: scaleX(0);
	}
	.open .bottom {
		transform: translateY(calc(var(--travel) * -1)) rotate(-45deg);
	}
	@media (prefers-reduced-motion: no-preference) {
		.bar {
			transition:
				transform var(--spring-bouncy-time) var(--spring-bouncy),
				opacity 180ms var(--ease-out);
		}
		.burger {
			transition: transform var(--spring-bouncy-time) var(--spring-bouncy);
		}
		:global(button:active) > .burger {
			transform: scale(0.86);
		}
	}
</style>
