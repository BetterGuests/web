import type { COETMap } from '@coet/map';

const TILT_PITCH = 60;
const TILT_MS = 600;
const THREE_D_MIN_ZOOM = 12;
const FLAT_PITCH = 1;

export class MapTilt {
	tilted = $state(false);
	closeEnough = $state(false);
	offered = $derived(this.closeEnough || this.tilted);
	#map: COETMap | undefined;
	#detailLoaded = false;

	attach(instance: COETMap) {
		this.#map = instance;
		this.#syncZoom();
		this.#syncPitch();
		instance.map.on('zoom', this.#syncZoom);
		instance.map.on('pitchend', this.#syncPitch);
		instance.map.on('moveend', this.#flattenWhenFar);
	}

	toggle = () => {
		if (!this.#map) return;
		const next = !this.tilted;
		if (next) this.#loadDetail();
		this.#easePitch(next ? TILT_PITCH : 0);
		this.tilted = next;
	};

	#syncZoom = () => {
		if (!this.#map) return;
		this.closeEnough = this.#map.map.getZoom() >= THREE_D_MIN_ZOOM;
	};

	#syncPitch = () => {
		if (!this.#map) return;
		this.tilted = this.#map.map.getPitch() > FLAT_PITCH;
	};

	#flattenWhenFar = () => {
		if (!this.#map || this.closeEnough || !this.tilted || this.#map.map.isMoving()) return;
		this.#easePitch(0);
	};

	#easePitch(pitch: number) {
		this.#map?.map.easeTo({ pitch, duration: TILT_MS });
	}

	#loadDetail() {
		if (!this.#map || this.#detailLoaded) return;
		this.#detailLoaded = true;
		this.#map.options.terrain = true;
		this.#map.options.buildings = true;
		this.#map.setPalette(this.#map.palette);
	}
}
