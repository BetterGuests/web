const STILL_CHECKING = 425;
const PAUSE_MS = 1000;
const MOST_TRIES = 15;

const wait = (ms: number) =>
	new Promise<void>((done) => {
		setTimeout(done, ms);
	});

function isStillChecking(error: unknown): boolean {
	return (
		typeof error === 'object' &&
		error !== null &&
		'status' in error &&
		error.status === STILL_CHECKING
	);
}

export async function untilChecked(
	send: () => Promise<unknown>,
	pause: (ms: number) => Promise<void> = wait
): Promise<void> {
	for (let tries = 1; ; tries += 1) {
		try {
			await send();
			return;
		} catch (error) {
			if (!isStillChecking(error) || tries >= MOST_TRIES) throw error;
			await pause(PAUSE_MS);
		}
	}
}
