export interface LatLon {
	readonly lat: number;
	readonly lon: number;
}

export type StayType =
	'House' | 'Cabin' | 'Villa' | 'Apartment' | 'Condo' | 'Townhouse' | 'Cottage' | 'Unique stay';

export type StayCategory = 'Room' | 'House' | 'Unique stay';

export type StayTypeFilter = 'Any' | StayCategory;

export interface StayHost {
	id: string;
	name: string;
	avatarUrl: string;
	since: number;
	replies: string;
}

export interface CashBackGroup {
	readonly key: string;
	readonly label: string;
	readonly amount: number;
	readonly chores: readonly string[];
}

export interface Stay {
	id: string;
	title: string;
	accent: string;
	location: string;
	coords: LatLon;
	type: StayType;
	category: StayCategory;
	earnsMoneyBack: boolean;
	cashBack?: readonly CashBackGroup[];
	rules: readonly string[];
	rulesSet: boolean;
	openToUnverified: boolean;
	meta: string;
	bedsLabel: string;
	rating: number | null;
	reviewCount: number;
	publishedAt: string;
	total: number | null;
	totalWas: number | null;
	cleaningFee: number;
	lat: number;
	lon: number;
	badge?: string;
	topPercent?: number;
	host: StayHost;
	guests: number;
	bedrooms: number;
	baths: number;
	minimumNights: number;
	quickTake: string;
	about: readonly string[];
	amenities: readonly string[];
	photos: string[];
	cardPhotos: string[];
	photoAlts?: string[];
	checkInTime: string;
	checkOutTime: string;
}

export interface HostProfile extends StayHost {
	stays: readonly Stay[];
}

export interface StayFilters {
	guests: number;
	minNightly: number;
	maxNightly: number;
	type: StayTypeFilter;
	propertyType: StayType | 'Any';
	amenities: string[];
}

export interface Interpretation {
	readonly place: string;
	readonly checkIn: string;
	readonly checkOut: string;
	readonly flexibleLength: string;
	readonly flexibleMonths: readonly number[];
	readonly adults: number;
	readonly children: number;
	readonly infants: number;
	readonly pets: number;
	readonly minNightly: number;
	readonly maxNightly: number;
	readonly stayType: string;
	readonly propertyType: string;
	readonly amenities: readonly string[];
	readonly unmatched: readonly string[];
}

export interface FilterAmenity {
	readonly key: string;
	readonly label: string;
	readonly image: string;
	readonly pattern: RegExp;
}

export interface LoadContext {
	fetch: typeof fetch;
	parent: () => Promise<{ apiBaseUrl?: string }>;
}

export interface PhotoTourSection {
	id: string;
	title: string;
	photos: string[];
}

export interface StayTileFields {
	imageUrl: string | undefined;
	images: string[];
	meta: string;
	price: string | undefined;
	was: string | undefined;
	saving: string | undefined;
	rating: number | null;
	reviewCount: number;
	isNew: boolean;
	badge: string | undefined;
}

export type CityVisits = Record<string, number>;

export interface LocatedItem {
	location: string;
}

export interface MacroRegionGroup<T> {
	name: string;
	title: string;
	items: T[];
}

export type Tint = 'blue' | 'coral' | 'green' | 'amber' | 'teal';

export interface CityArt {
	icon: string;
	tint: Tint;
}

export interface CityPlace extends CityArt {
	label: string;
	value: string;
}

export type MapPaletteKey =
	| 'sky'
	| 'horizon'
	| 'land'
	| 'residential'
	| 'park'
	| 'water'
	| 'waterLabel'
	| 'shade'
	| 'paper'
	| 'roadMajor'
	| 'roadMinor'
	| 'casing'
	| 'boundary'
	| 'building'
	| 'label'
	| 'labelStrong'
	| 'halo';

export type GlobeTint = Readonly<
	Partial<Record<'land' | 'water' | 'park', string>> & {
		relief?: Readonly<Record<string, number>>;
		reliefTint?: number;
	}
>;

export type MapPalette = Readonly<Record<MapPaletteKey, string>> & { readonly globe?: GlobeTint };

export interface NearbyPlace {
	id: string;
	name: string;
	detail: string;
	lat: number;
	lon: number;
	distanceKm: number;
}

export interface ClusterPoint {
	id: string;
	x: number;
	y: number;
	lat: number;
	lon: number;
}

export interface Cluster {
	ids: string[];
	lat: number;
	lon: number;
}

export interface RecentSearch {
	where: string;
	when: string;
}

export interface Wishlist {
	id: string;
	name: string;
	stayIds: string[];
	createdAt?: string;
	savedAt?: Record<string, string>;
}

export interface WishlistStore {
	items: Wishlist[];
	loaded: boolean;
	synced: boolean;
	failure: unknown;
}

export type WishlistChange =
	| { kind: 'create'; list: Wishlist }
	| { kind: 'rename'; listId: string; name: string }
	| { kind: 'delete'; listId: string }
	| { kind: 'restoreList'; list: Wishlist; index: number }
	| { kind: 'add'; listId: string; stayId: string }
	| { kind: 'remove'; listId: string; stayId: string }
	| { kind: 'restoreStay'; listId: string; stayId: string; index: number; savedAt?: string }
	| { kind: 'removeEverywhere'; stayId: string };

export interface WishlistRequest {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	body?: unknown;
}

export interface WishlistSyncDeps {
	send: (path: string, request?: WishlistRequest) => Promise<unknown>;
	readCopy: () => string | null;
	writeCopy: (value: string | null) => void;
	publish: (state: WishlistStore) => void;
	report: (failure: unknown) => void;
	now: () => number;
}

export interface SaveOptions {
	onsaved?: () => void;
	image?: string;
}

export interface SaveDialogState {
	isOpen: boolean;
	stayId: string | null;
	image: string | null;
	session: number;
}

export type SearchPanel = 'where' | 'when' | 'who';
export type DateMode = 'dates' | 'flex';
export type GuestKey = 'adults' | 'children' | 'infants' | 'pets';
export type Guests = Record<GuestKey, number>;

export interface FlexOption {
	readonly value: string;
	readonly label: string;
}

export interface GuestKind {
	readonly key: GuestKey;
	readonly label: string;
	readonly hint: string;
	readonly min: number;
}

export interface SearchState {
	open: SearchPanel | null;
	where: string;
	dateMode: DateMode;
	start: Date | null;
	end: Date | null;
	flex: string;
	stayLength: string;
	anyMonths: number[];
	guests: Guests;
}

export interface MonthGrid {
	name: string;
	cells: (Date | null)[];
}

export interface MonthTile {
	readonly label: string;
	readonly index: number;
	readonly year: number;
}

export interface Search {
	readonly state: SearchState;
	readonly whenText: string;
	readonly whoText: string;
	openPanel: (name: SearchPanel) => void;
	closePanel: () => void;
	toggleMonth: (index: number) => void;
	stepGuests: (key: GuestKey, delta: number) => void;
	pickPlace: (place: string) => void;
	clearAll: () => void;
}

export type ShareableStay = Pick<
	Stay,
	'id' | 'title' | 'location' | 'quickTake' | 'photos' | 'photoAlts'
>;

export interface ShareCard {
	title: string;
	description: string;
	url: string;
	image: string;
	imageAlt: string;
}
