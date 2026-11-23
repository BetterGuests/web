export function cityOf(location: string): string {
	return (location.split(',')[0] ?? '').trim();
}

export function regionOf(location: string): string {
	return (location.split(',').at(-1) ?? '').trim();
}
