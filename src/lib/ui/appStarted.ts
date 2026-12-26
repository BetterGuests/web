let started = false;

export function markAppStarted(): void {
	started = true;
}

export function hasAppStarted(): boolean {
	return started;
}
