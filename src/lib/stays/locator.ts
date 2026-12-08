import {
	failureStatus,
	shouldAdopt,
	type Fix,
	type GeoFailure,
	type GeoStatus
} from '#lib/stays/geolocate.ts';

export interface PositionLike {
	coords: { latitude: number; longitude: number; accuracy: number };
	timestamp: number;
}

export interface GeoApi {
	getCurrentPosition: (
		ok: (position: PositionLike) => void,
		fail: (error: { code: number }) => void,
		options?: PositionOptions
	) => void;
	watchPosition: (
		ok: (position: PositionLike) => void,
		fail: (error: { code: number }) => void,
		options?: PositionOptions
	) => number;
	clearWatch: (id: number) => void;
}

export interface PermissionsApi {
	query: (descriptor: { name: 'geolocation' }) => Promise<{ state: string }>;
}

type Read = { fix: Fix } | { failure: GeoFailure };

const FRESH_MS = 30_000;
const QUICK_READ: PositionOptions = {
	enableHighAccuracy: false,
	timeout: 8000,
	maximumAge: 60_000
};
const SHARP_READ: PositionOptions = { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 };
const WATCH: PositionOptions = { enableHighAccuracy: true, timeout: 30_000, maximumAge: 5000 };

function toFix(position: PositionLike): Fix {
	const { latitude, longitude, accuracy } = position.coords;
	return { lat: latitude, lon: longitude, accuracy, time: position.timestamp };
}

// One place that knows how to find the guest: a fast coarse read first, a sharper retry
// when that fails, then a watch that refines the dot and follows it while the page is shown.
export class Locator {
	status: GeoStatus = 'idle';
	fix: Fix | null = null;
	readonly #geo: GeoApi | undefined;
	readonly #permissions: PermissionsApi | undefined;
	readonly #changed: () => void;
	readonly #now: () => number;
	#watchId: number | null = null;
	#tracking = false;
	#pending: Promise<Fix | null> | undefined;

	constructor(
		geo: GeoApi | undefined,
		permissions: PermissionsApi | undefined,
		changed: () => void,
		now: () => number = Date.now
	) {
		this.#geo = geo;
		this.#permissions = permissions;
		this.#changed = changed;
		this.#now = now;
	}

	locate(): Promise<Fix | null> {
		if (this.#pending) return this.#pending;
		if (!this.#geo) {
			this.#set('unavailable');
			return Promise.resolve(null);
		}
		const fix = this.fix;
		if (fix && this.#now() - fix.time < FRESH_MS) {
			this.#set('located');
			this.#tracking = true;
			this.#startWatch();
			return Promise.resolve(fix);
		}
		const run = this.#acquire().finally(() => {
			this.#pending = undefined;
		});
		this.#pending = run;
		return run;
	}

	pause(): void {
		this.#stopWatch();
	}

	resume(): void {
		if (this.#tracking) this.#startWatch();
	}

	destroy(): void {
		this.#tracking = false;
		this.#stopWatch();
	}

	async #acquire(): Promise<Fix | null> {
		if ((await this.#permission()) === 'denied') {
			this.#fail('denied');
			return null;
		}
		this.#set('locating');
		let read = await this.#read(QUICK_READ);
		if ('failure' in read && read.failure !== 'denied') read = await this.#read(SHARP_READ);
		if ('failure' in read) {
			this.#fail(read.failure);
			return null;
		}
		this.fix = read.fix;
		this.#set('located');
		this.#tracking = true;
		this.#startWatch();
		return read.fix;
	}

	async #permission(): Promise<string> {
		try {
			return (await this.#permissions?.query({ name: 'geolocation' }))?.state ?? 'prompt';
		} catch {
			return 'prompt';
		}
	}

	#read(options: PositionOptions): Promise<Read> {
		return new Promise((settle) => {
			this.#geo?.getCurrentPosition(
				(position) => {
					settle({ fix: toFix(position) });
				},
				(error) => {
					settle({ failure: failureStatus(error.code) });
				},
				options
			);
		});
	}

	#startWatch(): void {
		if (!this.#geo || this.#watchId !== null) return;
		this.#watchId = this.#geo.watchPosition(
			(position) => {
				const next = toFix(position);
				if (!shouldAdopt(this.fix, next)) return;
				this.fix = next;
				this.#changed();
			},
			(error) => {
				// A slow or dropped reading is not worth telling the guest; losing permission is.
				if (failureStatus(error.code) !== 'denied') return;
				this.#tracking = false;
				this.#stopWatch();
				this.fix = null;
				this.#fail('denied');
			},
			WATCH
		);
	}

	#stopWatch(): void {
		if (this.#watchId === null) return;
		this.#geo?.clearWatch(this.#watchId);
		this.#watchId = null;
	}

	#fail(failure: GeoFailure): void {
		this.#set(failure);
	}

	#set(status: GeoStatus): void {
		this.status = status;
		this.#changed();
	}
}
