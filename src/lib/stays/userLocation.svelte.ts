import { Locator, type GeoApi, type PermissionsApi } from '#lib/stays/locator.ts';
import type { Fix, GeoStatus } from '#lib/stays/geolocate.ts';

export class UserLocation {
	status = $state<GeoStatus>('idle');
	fix = $state<Fix | null>(null);
	readonly #locator: Locator;

	constructor() {
		const hasNavigator = typeof navigator !== 'undefined';
		const geo: GeoApi | undefined =
			hasNavigator && 'geolocation' in navigator ? navigator.geolocation : undefined;
		const permissions: PermissionsApi | undefined = hasNavigator
			? navigator.permissions
			: undefined;
		this.#locator = new Locator(geo, permissions, () => {
			this.status = this.#locator.status;
			this.fix = this.#locator.fix;
		});
	}

	locate = () => this.#locator.locate();

	// Watching drains the battery: stop while the tab is hidden, pick up again when it returns.
	attach(): () => void {
		const onVisibility = () => {
			if (document.hidden) this.#locator.pause();
			else this.#locator.resume();
		};
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			document.removeEventListener('visibilitychange', onVisibility);
			this.#locator.destroy();
		};
	}
}
