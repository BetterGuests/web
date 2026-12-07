/**
 * Send, and only once that has worked, throw the paper plane. A failed send
 * never shows "Sent": the error comes back to the caller and nothing flies.
 */
export async function sendThenFly(
	send: () => Promise<void>,
	fly: (() => Promise<void>) | undefined,
	onSent?: () => void
): Promise<void> {
	await send();
	onSent?.();
	await fly?.();
}
