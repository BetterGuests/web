<script lang="ts">
	interface Props {
		scope?: HTMLElement;
		inert?: boolean;
	}

	let { scope, inert = false }: Props = $props();

	const EDGE_TOLERANCE = 4;
	const PEEK = 48;

	let canPrev = $state(false);
	let canNext = $state(false);

	const findList = () => scope?.querySelector<HTMLElement>('.bg-stay-list') ?? null;

	const measure = () => {
		const list = findList();
		if (!list) {
			canPrev = false;
			canNext = false;
			return;
		}
		canPrev = list.scrollLeft > EDGE_TOLERANCE;
		canNext = list.scrollLeft + list.clientWidth < list.scrollWidth - EDGE_TOLERANCE;
	};

	const page = (direction: 1 | -1) => {
		const list = findList();
		if (!list) return;
		list.scrollBy({ left: direction * (list.clientWidth - PEEK), behavior: 'smooth' });
	};

	$effect(() => {
		if (inert || !scope) return;
		const host = scope;
		const resize = new ResizeObserver(measure);
		const watchList = () => {
			resize.disconnect();
			const list = findList();
			if (list) resize.observe(list);
			measure();
		};
		const mutations = new MutationObserver(watchList);
		mutations.observe(host, { childList: true, subtree: true });
		host.addEventListener('scroll', measure, { capture: true, passive: true });
		watchList();
		return () => {
			resize.disconnect();
			mutations.disconnect();
			host.removeEventListener('scroll', measure, { capture: true });
		};
	});
</script>

<div class="arrows" aria-hidden={inert ? 'true' : undefined}>
	<button
		type="button"
		class="bg-stay-arrow arrow"
		aria-label="Scroll left"
		disabled={inert || !canPrev}
		tabindex={inert ? -1 : undefined}
		onclick={() => {
			page(-1);
		}}
	>
		<svg width="16" height="16" viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6" /></svg>
	</button>
	<button
		type="button"
		class="bg-stay-arrow arrow"
		aria-label="Scroll right"
		disabled={inert || !canNext}
		tabindex={inert ? -1 : undefined}
		onclick={() => {
			page(1);
		}}
	>
		<svg width="16" height="16" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" /></svg>
	</button>
</div>

<style>
	.arrows {
		display: flex;
		flex-shrink: 0;
		gap: 8px;
	}
	@media (max-width: 720px) {
		.arrows {
			display: none;
		}
	}
	.arrow {
		padding: 0;
		border: 0;
		cursor: pointer;
	}
	.arrow:disabled {
		color: var(--bg-ink-3);
		opacity: 0.45;
		cursor: default;
	}
	.arrow:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 2px;
	}
	@media (hover: hover) {
		.arrow:not(:disabled):hover {
			background: color-mix(in srgb, var(--bg-ink) 10%, var(--bg-sunken));
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.arrow {
			transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
		}
	}
</style>
