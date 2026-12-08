<script lang="ts">
	interface Props {
		city: string;
		year: string;
	}

	let { city, year }: Props = $props();
</script>

<figure class="stamp" aria-label={`${city}, ${year}`}>
	<span class="frame" aria-hidden="true">
		<span class="city serif">{city}</span>
		<span class="year">{year}</span>
	</span>
</figure>

<style>
	.stamp {
		align-self: center;
		margin: 8px 0;
		padding: 8px;
		border: 4px dotted var(--bg-sunken);
		background: var(--bg-sunken);
		rotate: -4deg;
	}
	.frame {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		min-width: 128px;
		padding: 20px 16px;
		border: 2px solid var(--bg-accent);
		color: var(--bg-accent);
		text-align: center;
	}
	.city {
		font-size: 24px;
		line-height: 1.1;
	}
	.year {
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.16em;
	}
</style>
