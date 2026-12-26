import { failureOf } from '#lib/api/api.ts';
import {
	fetchListingSetup,
	removeListingPhoto,
	reorderListingPhotos,
	uploadListingPhoto,
	type ListingSetup
} from '#lib/api/listingMedia.ts';
import {
	MAX_PHOTOS,
	isRefusedPhoto,
	photoChoiceProblem,
	refusedPhotoNotice
} from './listingMedia.ts';

interface UploadProgress {
	preview: string;
	done: number;
	total: number;
	added: number;
	finished: boolean;
}

const FINISHED_TOAST_MS = 2600;
const UPLOAD_CONCURRENCY = 3;

function keepParallelAdds(
	latest: ListingSetup,
	current: ListingSetup | null,
	listedBefore: readonly string[]
): ListingSetup {
	const known = [...listedBefore, ...latest.photos.map((photo) => photo.id)];
	const addedElsewhere = (current?.photos ?? []).filter((photo) => !known.includes(photo.id));
	return { ...latest, photos: [...latest.photos, ...addedElsewhere] };
}

export class ListingPhotos {
	setup = $state<ListingSetup | null>(null);
	message = $state('');
	uploading = $state(false);
	inFlight = $state(0);
	queued = $state(0);
	finished = $state(0);
	progress = $state<UploadProgress | null>(null);
	#removingIds = $state<string[]>([]);
	#latestReorder = 0;
	#progressTimer: ReturnType<typeof setTimeout> | undefined;
	readonly #listingId: () => string;
	readonly #explain: (error: unknown) => Promise<string>;

	readonly shown = $derived(
		(this.setup?.photos ?? []).filter((photo) => !this.#removingIds.includes(photo.id))
	);
	readonly count = $derived(this.shown.length);
	readonly sortable = $derived(this.inFlight === 0 && this.#removingIds.length === 0);

	constructor(listingId: () => string, explain: (error: unknown) => Promise<string>) {
		this.#listingId = listingId;
		this.#explain = explain;
	}

	async load(): Promise<void> {
		this.setup = await fetchListingSetup(this.#listingId());
	}

	#showProgress(next: UploadProgress | null) {
		clearTimeout(this.#progressTimer);
		if (this.progress?.preview && this.progress.preview !== next?.preview)
			URL.revokeObjectURL(this.progress.preview);
		this.progress = next;
	}

	async add(files: File[]): Promise<void> {
		if (!files.length || this.uploading) return;
		const listingId = this.#listingId();
		this.uploading = true;
		this.message = '';
		const room = MAX_PHOTOS - this.count;
		const refused: string[] = [];
		const batch = files.slice(0, room).filter((file) => {
			const problem = photoChoiceProblem(file.type, file.size, file.name);
			if (problem) this.message = problem;
			return !problem;
		});
		const listedBefore = (this.setup?.photos ?? []).map((photo) => photo.id);
		this.queued = batch.length;
		this.finished = 0;
		let added = 0;
		let started = 0;
		let stopped = false;

		const uploadNext = async (): Promise<void> => {
			for (let file = batch[started]; !stopped && file; file = batch[started]) {
				started += 1;
				this.inFlight += 1;
				this.#showProgress({
					preview: URL.createObjectURL(file),
					done: this.finished,
					total: batch.length,
					added,
					finished: false
				});
				try {
					const latest = await uploadListingPhoto(listingId, file);
					this.setup = keepParallelAdds(latest, this.setup, listedBefore);
					added += 1;
				} catch (error) {
					if (isRefusedPhoto(error)) {
						refused.push(refusedPhotoNotice(file.name, failureOf(error).message));
					} else {
						stopped = true;
						this.message = await this.#explain(error);
					}
				} finally {
					this.inFlight -= 1;
					this.finished += 1;
					if (this.progress) this.progress = { ...this.progress, done: this.finished, added };
				}
			}
		};

		await Promise.all(
			Array.from({ length: Math.min(UPLOAD_CONCURRENCY, batch.length) }, uploadNext)
		);
		if (added) {
			try {
				await this.load();
			} catch {
				this.message ||= 'Some photos may not show yet. Refresh to see them all.';
			}
		}
		if (files.length > room) this.message = `A listing can have up to ${MAX_PHOTOS} photos.`;
		this.message = [...refused, this.message].filter(Boolean).join('\n');
		this.uploading = false;
		if (!added || !this.progress) {
			this.#showProgress(null);
			return;
		}
		this.progress = { ...this.progress, added, finished: true };
		this.#progressTimer = setTimeout(() => {
			this.#showProgress(null);
		}, FINISHED_TOAST_MS);
	}

	async remove(photoId: string): Promise<void> {
		if (this.#removingIds.includes(photoId)) return;
		this.#removingIds = [...this.#removingIds, photoId];
		this.message = '';
		try {
			this.setup = await removeListingPhoto(this.#listingId(), photoId);
		} catch (error) {
			this.message = await this.#explain(error);
		} finally {
			this.#removingIds = this.#removingIds.filter((id) => id !== photoId);
		}
	}

	async reorder(photoIds: string[]): Promise<void> {
		if (!this.setup) return;
		const before = this.setup;
		const ticket = ++this.#latestReorder;
		this.setup = {
			...before,
			photos: photoIds.flatMap((id) => before.photos.find((photo) => photo.id === id) ?? [])
		};
		this.message = '';
		try {
			const saved = await reorderListingPhotos(this.#listingId(), photoIds);
			if (ticket === this.#latestReorder) this.setup = saved;
		} catch (error) {
			if (ticket !== this.#latestReorder) return;
			this.setup = before;
			this.message = await this.#explain(error);
		}
	}
}
