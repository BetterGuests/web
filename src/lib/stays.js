import { api, setApiBaseUrl } from '#lib/api.js';

export const SAMPLE_NIGHTS = 3;

const MEMBER_SAVING_SENTENCE = 'as a member';
const CENTS_PER_DOLLAR = 100;
const PARAGRAPH_BREAK = /\n{2,}/;
const NOT_FOUND = 404;
const BAD_REQUEST = 400;

const TYPE_LABELS = {
	house: 'House',
	cabin: 'Cabin',
	villa: 'Villa',
	apartment: 'Apartment',
	condo: 'Condo',
	townhouse: 'Townhouse',
	cottage: 'Cottage',
	unique: 'Unique stay'
};

/**
 * @typedef {Object} Stay
 * @property {string} id
 * @property {string} title
 * @property {string} accent
 * @property {string} location
 * @property {{ lat: number, lon: number }} coords
 * @property {string} type
 * @property {string} category
 * @property {boolean} earnsMoneyBack
 * @property {boolean} openToUnverified
 * @property {string} meta
 * @property {string} bedsLabel
 * @property {number | null} rating
 * @property {number} reviewCount
 * @property {number | null} total
 * @property {number | null} totalWas
 * @property {number} lat
 * @property {number} lon
 * @property {string} [badge]
 * @property {{ id: string, name: string, since: number, replies: string }} host
 * @property {number} guests
 * @property {number} bedrooms
 * @property {number} baths
 * @property {number} minimumNights
 * @property {string} quickTake
 * @property {string[]} about
 * @property {string[]} amenities
 * @property {string[]} photos
 * @property {{ name: string, from: string, date: string, text: string }[]} reviews
 */

/**
 * @typedef {Object} StayFilters
 * @property {number} guests
 * @property {number} minNightly
 * @property {number} maxNightly
 * @property {string} type
 * @property {string[]} amenities
 */

/**
 * @typedef {Object} LoadContext
 * @property {typeof fetch} fetch
 * @property {() => Promise<{ apiBaseUrl?: string }>} parent
 */

export const STAY_TYPES = ['Any', 'Room', 'House', 'Unique stay'];

/**
 * @param {{ type?: string, property_type?: string }} listing
 */
function stayCategory(listing) {
	if (listing.type && listing.type !== 'entire_place') return 'Room';
	if (listing.property_type === 'unique') return 'Unique stay';
	return 'House';
}
export const FILTER_AMENITIES = [
	{ key: 'parking', label: 'Free parking', image: '/icons/parking.webp', pattern: /parking/i },
	{
		key: 'selfCheckin',
		label: 'Self check-in',
		image: '/icons/self-checkin.webp',
		pattern: /self check-in/i
	},
	{ key: 'pets', label: 'Pets allowed', image: '/icons/pets.webp', pattern: /^pets allowed$/i },
	{ key: 'wifi', label: 'Fast wifi', icon: 'wifi', pattern: /wifi/i },
	{ key: 'pool', label: 'Pool', icon: 'pool', pattern: /pool/i }
];
export const DEFAULT_MAX_NIGHTLY = 1000;

/** @type {StayFilters} */
export const DEFAULT_FILTERS = {
	guests: 1,
	minNightly: 0,
	maxNightly: DEFAULT_MAX_NIGHTLY,
	type: 'Any',
	amenities: []
};

/** @param {string} key */
function amenityLabel(key) {
	const words = key.replaceAll('_', ' ');
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/** @param {string} name */
function hostId(name) {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * @param {any} listing
 * @returns {Stay}
 */
export function toStay(listing) {
	const location = [listing.location.city, listing.location.region].filter(Boolean).join(', ');
	const nightly = listing.price ? listing.price.nightly_cents / CENTS_PER_DOLLAR : null;
	const hostName = listing.host_name || 'Host';
	const photos = [...listing.photos]
		.sort((/** @type {any} */ a, /** @type {any} */ b) => a.position - b.position)
		.map((/** @type {any} */ photo) => photo.url);
	const bedsLabel = `${listing.beds} ${listing.beds === 1 ? 'bed' : 'beds'}`;
	const about = listing.description.split(PARAGRAPH_BREAK).filter(Boolean);
	return {
		id: listing.id,
		title: listing.title,
		accent: '',
		location,
		coords: { lat: listing.location.latitude, lon: listing.location.longitude },
		type: TYPE_LABELS[/** @type {keyof typeof TYPE_LABELS} */ (listing.property_type)] ?? 'House',
		category: stayCategory(listing),
		earnsMoneyBack: true,
		openToUnverified: true,
		meta: `${listing.location.city} · ${bedsLabel}`,
		bedsLabel,
		rating: listing.rating ? listing.rating.average : null,
		reviewCount: listing.rating ? listing.rating.count : 0,
		total: nightly === null ? null : nightly * SAMPLE_NIGHTS,
		totalWas: null,
		lat: listing.location.latitude,
		lon: listing.location.longitude,
		host: {
			id: hostId(hostName),
			name: hostName,
			since: new Date(listing.created_at).getFullYear(),
			replies: ''
		},
		guests: listing.max_guests,
		bedrooms: listing.bedrooms,
		baths: listing.bathrooms,
		minimumNights: listing.minimum_nights,
		quickTake: listing.summary || about[0] || '',
		about: about.length > 0 ? about : [listing.description],
		amenities: listing.amenities.map(amenityLabel),
		photos,
		reviews: []
	};
}

/** @param {LoadContext['parent']} parent */
async function configureApi(parent) {
	const { apiBaseUrl } = await parent();
	setApiBaseUrl(apiBaseUrl);
}

/**
 * @param {LoadContext} context
 * @returns {Promise<Stay[]>}
 */
export async function loadStays({ fetch, parent }) {
	await configureApi(parent);
	const body = await api('/api/v1/listings', { fetch });
	return body.listings.map(toStay);
}

/**
 * @param {LoadContext} context
 * @param {string} id
 * @returns {Promise<Stay | null>}
 */
export async function loadStay({ fetch, parent }, id) {
	await configureApi(parent);
	try {
		return toStay(await api(`/api/v1/listings/${encodeURIComponent(id)}`, { fetch }));
	} catch (failure) {
		const status = /** @type {any} */ (failure)?.status;
		if (status === NOT_FOUND || status === BAD_REQUEST) return null;
		throw failure;
	}
}

/**
 * @param {LoadContext} context
 * @param {string} id
 */
export async function loadHost({ fetch, parent }, id) {
	const all = await loadStays({ fetch, parent });
	const hosted = all.filter((stay) => stay.host.id === id);
	if (hosted.length === 0) return null;
	return { ...hosted[0].host, stays: hosted };
}

/**
 * @param {Stay} stay
 * @param {StayFilters} filters
 */
export function matchesFilters(stay, filters) {
	const nightly = nightlyPrice(stay);
	return (
		stay.guests >= filters.guests &&
		nightly >= filters.minNightly &&
		(nightly <= filters.maxNightly || filters.maxNightly >= DEFAULT_MAX_NIGHTLY) &&
		(filters.type === 'Any' || stay.category === filters.type) &&
		filters.amenities.every((key) => {
			const option = FILTER_AMENITIES.find((item) => item.key === key);
			return option ? stay.amenities.some((name) => option.pattern.test(name)) : true;
		})
	);
}

/** @param {number} amount */
export function formatUsd(amount) {
	return `$${Math.round(amount).toLocaleString('en-US')}`;
}

/** @param {Stay} stay */
export function nightlyPrice(stay) {
	return stay.total === null ? 0 : Math.round(stay.total / SAMPLE_NIGHTS);
}

/** @param {Stay} stay */
export function nightlyWas(stay) {
	return stay.totalWas === null ? 0 : Math.round(stay.totalWas / SAMPLE_NIGHTS);
}

/** @param {Stay} stay */
export function savingPercent(stay) {
	if (stay.total === null || stay.totalWas === null) return 0;
	return Math.round((1 - stay.total / stay.totalWas) * 100);
}

/** @param {Stay} stay */
export function savingLabel(stay) {
	const percent = savingPercent(stay);
	return percent > 0 ? `${percent}% off ${MEMBER_SAVING_SENTENCE}` : '';
}

/** @param {Stay} stay */
export function photoTour(stay) {
	return [{ id: 'photos', title: 'Photos', photos: stay.photos }];
}
