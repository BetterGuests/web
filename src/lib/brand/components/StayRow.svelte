<script>
	import './stay-row.css';

	/**
	 * @typedef {Object} Props
	 * @property {string} title
	 * @property {string} href
	 * @property {string} [label]
	 * @property {import('svelte').Snippet} children
	 */

	/** @type {Props} */
	let { title, href, label = `See all stays: ${title}`, children } = $props();

	const headingId = $props.id();
</script>

<section class="bg-stay-row" aria-labelledby={headingId}>
	<h3 id={headingId} class="heading">
		<a class="bg-stay-head link" {href} aria-label={label}>
			<span class="name">{title}</span>
			<span class="bg-stay-arrow" aria-hidden="true">
				<svg width="16" height="16" viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" /></svg>
			</span>
		</a>
	</h3>
	{@render children()}
</section>

<style>
	.heading {
		margin: 0;
		font-family: var(--bg-sans);
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.01em;
		line-height: 1.2;
	}
	.link {
		border-radius: 12px;
		color: var(--bg-ink);
		text-decoration: none;
	}
	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.link:focus-visible {
		outline: 2px solid var(--bg-focus);
		outline-offset: 4px;
	}
	@media (hover: hover) {
		.link:hover .bg-stay-arrow {
			background: color-mix(in srgb, var(--bg-ink) 10%, var(--bg-sunken));
		}
	}
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.link .bg-stay-arrow {
			transition: background-color var(--bg-hover-time) var(--bg-hover-ease);
		}
	}
</style>
