<script lang="ts">
	interface Props {
		size?: number;
		color?: string;
		label?: string;
	}

	let { size = 24, color = 'var(--bg-accent)', label = '' }: Props = $props();

	const uid = $props.id();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	role={label ? 'img' : undefined}
	aria-label={label || undefined}
	aria-hidden={label ? undefined : 'true'}
>
	<mask id="check-{uid}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"
		><rect width="24" height="24" fill="#fff" /><path
			d="M8.7 12.1l2.2 2.2 4.4-4.6"
			fill="none"
			stroke="#000"
			stroke-width="1.15"
			stroke-linecap="butt"
			stroke-linejoin="miter"
		/></mask
	><circle cx="12" cy="12" r="11.1" fill="none" stroke={color} stroke-width="0.7" /><path
		mask="url(#check-{uid})"
		fill={color}
		stroke={color}
		stroke-width="0.5"
		stroke-linejoin="miter"
		d="M12.000 2.900L14.045 4.369L16.550 4.119L17.586 6.414L19.881 7.450L19.631 9.955L21.100 12.000L19.631 14.045L19.881 16.550L17.586 17.586L16.550 19.881L14.045 19.631L12.000 21.100L9.955 19.631L7.450 19.881L6.414 17.586L4.119 16.550L4.369 14.045L2.900 12.000L4.369 9.955L4.119 7.450L6.414 6.414L7.450 4.119L9.955 4.369Z"
	/>
</svg>
