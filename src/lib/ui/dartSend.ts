export async function sendThenFly(
	send: () => Promise<void>,
	fly: (() => Promise<void>) | undefined,
	onSent?: () => void
): Promise<void> {
	await send();
	onSent?.();
	await fly?.();
}
