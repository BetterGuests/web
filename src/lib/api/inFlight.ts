export class InFlight<T> {
	readonly #running = new Map<string, Promise<T>>();

	share(key: string, start: () => Promise<T>): Promise<T> {
		const running = this.#running.get(key);
		if (running) return running;
		const started = start().finally(() => {
			this.#running.delete(key);
		});
		this.#running.set(key, started);
		return started;
	}
}
