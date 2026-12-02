// MOCK-LISTINGS: sample stays for design review. Enabled by MOCK_LISTINGS=true.
//
// To turn off: unset MOCK_LISTINGS (nothing else changes).
// To remove for good:
//   1. Delete this file and mockListings.test.ts.
//   2. Run `grep -rn MOCK-LISTINGS src` and delete each tagged line or block
//      (src/env.ts and src/lib/stays/stays.ts).
//   3. Run `pnpm lint && pnpm typecheck && pnpm test`.

import { readString } from '#lib/api/json.ts';

const DAY_MS = 24 * 60 * 60 * 1000;
const CENTS_PER_DOLLAR = 100;
const PHOTOS_PER_LISTING = 4;
const MOCK_PREFIX = 'mock-';

type PropertyType =
	'house' | 'cabin' | 'villa' | 'apartment' | 'condo' | 'townhouse' | 'cottage' | 'unique';

interface Seed {
	readonly title: string;
	readonly city: string;
	readonly region: string;
	readonly lat: number;
	readonly lon: number;
	readonly property: PropertyType;
	readonly room?: boolean;
	readonly bedrooms: number;
	readonly beds: number;
	readonly baths: number;
	readonly guests: number;
	readonly nightly: number;
	readonly cleaning: number;
	readonly rating: number | null;
	readonly reviews: number;
	readonly publishedDaysAgo: number;
	readonly host: string;
	readonly hue: number;
	readonly amenities: readonly string[];
}

const SEEDS: readonly Seed[] = [
	// West Coast
	{
		title: 'Cliffside Glass House',
		city: 'Big Sur',
		region: 'CA',
		lat: 36.27,
		lon: -121.81,
		property: 'house',
		bedrooms: 3,
		beds: 4,
		baths: 2,
		guests: 6,
		nightly: 612,
		cleaning: 150,
		rating: 4.97,
		reviews: 84,
		publishedDaysAgo: 400,
		host: 'Marisol Vega',
		hue: 205,
		amenities: ['wifi', 'parking', 'hot_tub', 'fireplace']
	},
	{
		title: 'Joshua Tree Desert Dome',
		city: 'Joshua Tree',
		region: 'CA',
		lat: 34.13,
		lon: -116.31,
		property: 'unique',
		bedrooms: 1,
		beds: 1,
		baths: 1,
		guests: 2,
		nightly: 289,
		cleaning: 75,
		rating: 4.92,
		reviews: 131,
		publishedDaysAgo: 520,
		host: 'Theo Marsh',
		hue: 28,
		amenities: ['wifi', 'pool', 'parking']
	},
	{
		title: 'Venice Canal Bungalow',
		city: 'Los Angeles',
		region: 'CA',
		lat: 33.99,
		lon: -118.47,
		property: 'cottage',
		bedrooms: 2,
		beds: 2,
		baths: 1,
		guests: 4,
		nightly: 340,
		cleaning: 95,
		rating: 4.81,
		reviews: 47,
		publishedDaysAgo: 300,
		host: 'Priya Nair',
		hue: 175,
		amenities: ['wifi', 'pets']
	},
	{
		title: 'Quiet Room in a Mission Victorian',
		city: 'San Francisco',
		region: 'CA',
		lat: 37.76,
		lon: -122.42,
		property: 'apartment',
		room: true,
		bedrooms: 1,
		beds: 1,
		baths: 1,
		guests: 2,
		nightly: 118,
		cleaning: 30,
		rating: 4.74,
		reviews: 22,
		publishedDaysAgo: 210,
		host: 'Dana Whitfield',
		hue: 340,
		amenities: ['wifi']
	},
	{
		title: 'Tahoe Pines A-Frame',
		city: 'Truckee',
		region: 'CA',
		lat: 39.33,
		lon: -120.18,
		property: 'cabin',
		bedrooms: 3,
		beds: 5,
		baths: 2,
		guests: 8,
		nightly: 455,
		cleaning: 140,
		rating: 4.95,
		reviews: 63,
		publishedDaysAgo: 360,
		host: 'Lars Okafor',
		hue: 150,
		amenities: ['wifi', 'parking', 'fireplace', 'hot_tub', 'pets']
	},
	{
		title: 'Pioneer Square Loft',
		city: 'Seattle',
		region: 'WA',
		lat: 47.6,
		lon: -122.33,
		property: 'apartment',
		bedrooms: 1,
		beds: 1,
		baths: 1,
		guests: 3,
		nightly: 205,
		cleaning: 60,
		rating: 4.88,
		reviews: 39,
		publishedDaysAgo: 250,
		host: 'Amara Cole',
		hue: 220,
		amenities: ['wifi', 'parking']
	},
	{
		title: 'Orcas Island Tide House',
		city: 'Eastsound',
		region: 'WA',
		lat: 48.7,
		lon: -122.91,
		property: 'house',
		bedrooms: 2,
		beds: 3,
		baths: 2,
		guests: 5,
		nightly: 378,
		cleaning: 120,
		rating: null,
		reviews: 0,
		publishedDaysAgo: 1,
		host: 'Ines Halvorsen',
		hue: 195,
		amenities: ['wifi', 'parking', 'fireplace']
	},
	{
		title: 'Hood River Orchard Cottage',
		city: 'Hood River',
		region: 'OR',
		lat: 45.71,
		lon: -121.52,
		property: 'cottage',
		bedrooms: 2,
		beds: 2,
		baths: 1,
		guests: 4,
		nightly: 232,
		cleaning: 80,
		rating: 4.9,
		reviews: 28,
		publishedDaysAgo: 330,
		host: 'Wes Tanaka',
		hue: 95,
		amenities: ['wifi', 'pets', 'parking']
	},
	{
		title: 'Sedona Red Rock Villa',
		city: 'Sedona',
		region: 'AZ',
		lat: 34.87,
		lon: -111.76,
		property: 'villa',
		bedrooms: 4,
		beds: 5,
		baths: 3,
		guests: 9,
		nightly: 740,
		cleaning: 220,
		rating: 4.96,
		reviews: 71,
		publishedDaysAgo: 440,
		host: 'Camila Reyes',
		hue: 18,
		amenities: ['wifi', 'pool', 'hot_tub', 'parking']
	},
	{
		title: 'Wailea Ocean Condo',
		city: 'Kihei',
		region: 'HI',
		lat: 20.69,
		lon: -156.44,
		property: 'condo',
		bedrooms: 2,
		beds: 3,
		baths: 2,
		guests: 6,
		nightly: 395,
		cleaning: 130,
		rating: 4.78,
		reviews: 52,
		publishedDaysAgo: 280,
		host: 'Keoni Akana',
		hue: 190,
		amenities: ['wifi', 'pool', 'parking']
	},
	{
		title: 'Aspen Ridge Chalet',
		city: 'Aspen',
		region: 'CO',
		lat: 39.19,
		lon: -106.82,
		property: 'cabin',
		bedrooms: 5,
		beds: 7,
		baths: 4,
		guests: 12,
		nightly: 1180,
		cleaning: 350,
		rating: 4.99,
		reviews: 38,
		publishedDaysAgo: 380,
		host: 'Grant Holloway',
		hue: 210,
		amenities: ['wifi', 'hot_tub', 'fireplace', 'parking']
	},
	{
		title: 'Boulder Creekside Townhouse',
		city: 'Boulder',
		region: 'CO',
		lat: 40.01,
		lon: -105.27,
		property: 'townhouse',
		bedrooms: 3,
		beds: 3,
		baths: 2,
		guests: 6,
		nightly: 265,
		cleaning: 90,
		rating: 4.69,
		reviews: 18,
		publishedDaysAgo: 120,
		host: 'Nora Lindqvist',
		hue: 60,
		amenities: ['wifi', 'parking', 'pets']
	},
	{
		title: 'Moab Slickrock Hideaway',
		city: 'Moab',
		region: 'UT',
		lat: 38.57,
		lon: -109.55,
		property: 'house',
		bedrooms: 2,
		beds: 3,
		baths: 1,
		guests: 5,
		nightly: 248,
		cleaning: 85,
		rating: 4.93,
		reviews: 90,
		publishedDaysAgo: 470,
		host: 'Rafael Ortiz',
		hue: 22,
		amenities: ['wifi', 'parking', 'pets', 'hot_tub']
	},
	// Midwest
	{
		title: 'Lakeshore Greystone',
		city: 'Chicago',
		region: 'IL',
		lat: 41.93,
		lon: -87.64,
		property: 'townhouse',
		bedrooms: 3,
		beds: 4,
		baths: 2,
		guests: 7,
		nightly: 310,
		cleaning: 110,
		rating: 4.85,
		reviews: 58,
		publishedDaysAgo: 340,
		host: 'Bridget Kowalski',
		hue: 215,
		amenities: ['wifi', 'parking']
	},
	{
		title: 'Wicker Park Garden Studio',
		city: 'Chicago',
		region: 'IL',
		lat: 41.91,
		lon: -87.68,
		property: 'apartment',
		bedrooms: 0,
		beds: 1,
		baths: 1,
		guests: 2,
		nightly: 129,
		cleaning: 40,
		rating: 4.62,
		reviews: 14,
		publishedDaysAgo: 90,
		host: 'Dev Patel',
		hue: 130,
		amenities: ['wifi']
	},
	{
		title: 'Door County Cherry Cabin',
		city: 'Sister Bay',
		region: 'WI',
		lat: 45.19,
		lon: -87.12,
		property: 'cabin',
		bedrooms: 2,
		beds: 3,
		baths: 1,
		guests: 5,
		nightly: 215,
		cleaning: 75,
		rating: 4.94,
		reviews: 44,
		publishedDaysAgo: 410,
		host: 'Hannah Berg',
		hue: 5,
		amenities: ['wifi', 'fireplace', 'pets', 'parking']
	},
	{
		title: 'North Shore Lighthouse Keeper’s House',
		city: 'Two Harbors',
		region: 'MN',
		lat: 47.02,
		lon: -91.67,
		property: 'unique',
		bedrooms: 3,
		beds: 4,
		baths: 2,
		guests: 7,
		nightly: 360,
		cleaning: 120,
		rating: 4.98,
		reviews: 33,
		publishedDaysAgo: 365,
		host: 'Anders Lund',
		hue: 200,
		amenities: ['wifi', 'fireplace', 'parking']
	},
	{
		title: 'Warehouse District Penthouse',
		city: 'Minneapolis',
		region: 'MN',
		lat: 44.98,
		lon: -93.27,
		property: 'condo',
		bedrooms: 2,
		beds: 2,
		baths: 2,
		guests: 4,
		nightly: 275,
		cleaning: 95,
		rating: 4.8,
		reviews: 26,
		publishedDaysAgo: 150,
		host: 'Simone Adeyemi',
		hue: 260,
		amenities: ['wifi', 'parking', 'pool']
	},
	{
		title: 'Lake Michigan Dune Retreat',
		city: 'Saugatuck',
		region: 'MI',
		lat: 42.66,
		lon: -86.2,
		property: 'house',
		bedrooms: 4,
		beds: 6,
		baths: 3,
		guests: 10,
		nightly: 520,
		cleaning: 180,
		rating: 4.91,
		reviews: 67,
		publishedDaysAgo: 430,
		host: 'Colin Frost',
		hue: 185,
		amenities: ['wifi', 'hot_tub', 'parking', 'pets', 'fireplace']
	},
	{
		title: 'Ohio Farmhouse by the Creek',
		city: 'Yellow Springs',
		region: 'OH',
		lat: 39.8,
		lon: -83.89,
		property: 'house',
		bedrooms: 3,
		beds: 4,
		baths: 2,
		guests: 6,
		nightly: 189,
		cleaning: 70,
		rating: null,
		reviews: 0,
		publishedDaysAgo: 0,
		host: 'Tess Brandt',
		hue: 80,
		amenities: ['wifi', 'pets', 'parking']
	},
	{
		title: 'Kansas City Jazz District Flat',
		city: 'Kansas City',
		region: 'MO',
		lat: 39.09,
		lon: -94.58,
		property: 'apartment',
		bedrooms: 1,
		beds: 1,
		baths: 1,
		guests: 2,
		nightly: 112,
		cleaning: 35,
		rating: 4.7,
		reviews: 11,
		publishedDaysAgo: 75,
		host: 'Marcus Bell',
		hue: 300,
		amenities: ['wifi']
	},
	// East Coast
	{
		title: 'Brooklyn Brownstone Parlor Floor',
		city: 'Brooklyn',
		region: 'NY',
		lat: 40.68,
		lon: -73.97,
		property: 'apartment',
		bedrooms: 2,
		beds: 2,
		baths: 1,
		guests: 4,
		nightly: 335,
		cleaning: 100,
		rating: 4.89,
		reviews: 112,
		publishedDaysAgo: 500,
		host: 'Leah Goldman',
		hue: 15,
		amenities: ['wifi', 'pets']
	},
	{
		title: 'Catskills Waterfall Cabin',
		city: 'Phoenicia',
		region: 'NY',
		lat: 42.08,
		lon: -74.31,
		property: 'cabin',
		bedrooms: 2,
		beds: 3,
		baths: 1,
		guests: 5,
		nightly: 298,
		cleaning: 95,
		rating: 4.96,
		reviews: 76,
		publishedDaysAgo: 450,
		host: 'Jonah Pruitt',
		hue: 120,
		amenities: ['wifi', 'hot_tub', 'fireplace', 'pets', 'parking']
	},
	{
		title: 'Beacon Hill Carriage House',
		city: 'Boston',
		region: 'MA',
		lat: 42.36,
		lon: -71.07,
		property: 'townhouse',
		bedrooms: 2,
		beds: 2,
		baths: 2,
		guests: 4,
		nightly: 345,
		cleaning: 110,
		rating: 4.83,
		reviews: 35,
		publishedDaysAgo: 260,
		host: 'Eleanor Whitcomb',
		hue: 355,
		amenities: ['wifi', 'fireplace']
	},
	{
		title: 'Cape Cod Dune Shack',
		city: 'Wellfleet',
		region: 'MA',
		lat: 41.94,
		lon: -70.03,
		property: 'unique',
		bedrooms: 1,
		beds: 2,
		baths: 1,
		guests: 4,
		nightly: 275,
		cleaning: 80,
		rating: 4.97,
		reviews: 41,
		publishedDaysAgo: 390,
		host: 'Hal Souza',
		hue: 45,
		amenities: ['wifi', 'parking']
	},
	{
		title: 'Acadia Harbor Cottage',
		city: 'Bar Harbor',
		region: 'ME',
		lat: 44.39,
		lon: -68.2,
		property: 'cottage',
		bedrooms: 2,
		beds: 3,
		baths: 1,
		guests: 5,
		nightly: 310,
		cleaning: 100,
		rating: 4.92,
		reviews: 59,
		publishedDaysAgo: 420,
		host: 'Gwen Dufresne',
		hue: 200,
		amenities: ['wifi', 'fireplace', 'pets', 'parking']
	},
	{
		title: 'Charleston Single House',
		city: 'Charleston',
		region: 'SC',
		lat: 32.78,
		lon: -79.93,
		property: 'house',
		bedrooms: 3,
		beds: 4,
		baths: 3,
		guests: 7,
		nightly: 480,
		cleaning: 150,
		rating: 4.87,
		reviews: 82,
		publishedDaysAgo: 480,
		host: 'Beau Caldwell',
		hue: 335,
		amenities: ['wifi', 'pool', 'parking']
	},
	{
		title: 'Key West Conch Villa',
		city: 'Key West',
		region: 'FL',
		lat: 24.55,
		lon: -81.78,
		property: 'villa',
		bedrooms: 3,
		beds: 4,
		baths: 3,
		guests: 8,
		nightly: 690,
		cleaning: 200,
		rating: 4.94,
		reviews: 55,
		publishedDaysAgo: 350,
		host: 'Lucia Ferreira',
		hue: 170,
		amenities: ['wifi', 'pool', 'parking', 'pets']
	},
	{
		title: 'Smoky Mountain Treehouse',
		city: 'Gatlinburg',
		region: 'TN',
		lat: 35.71,
		lon: -83.51,
		property: 'unique',
		bedrooms: 1,
		beds: 1,
		baths: 1,
		guests: 2,
		nightly: 225,
		cleaning: 65,
		rating: 4.9,
		reviews: 97,
		publishedDaysAgo: 460,
		host: 'Wade Pickett',
		hue: 110,
		amenities: ['wifi', 'hot_tub', 'parking']
	},
	{
		title: 'Austin Bouldin Creek Bungalow',
		city: 'Austin',
		region: 'TX',
		lat: 30.24,
		lon: -97.76,
		property: 'cottage',
		bedrooms: 2,
		beds: 2,
		baths: 1,
		guests: 4,
		nightly: 245,
		cleaning: 80,
		rating: 4.76,
		reviews: 31,
		publishedDaysAgo: 200,
		host: 'Rosa Delgado',
		hue: 30,
		amenities: ['wifi', 'pool', 'pets', 'parking']
	},
	// More places
	{
		title: 'Lakefront Lodge Suite',
		city: 'Banff',
		region: 'Alberta',
		lat: 51.18,
		lon: -115.57,
		property: 'cabin',
		bedrooms: 2,
		beds: 3,
		baths: 2,
		guests: 6,
		nightly: 420,
		cleaning: 130,
		rating: 4.95,
		reviews: 48,
		publishedDaysAgo: 370,
		host: 'Fiona McLeod',
		hue: 195,
		amenities: ['wifi', 'fireplace', 'hot_tub', 'parking']
	},
	{
		title: 'Cenote Garden Casita',
		city: 'Tulum',
		region: 'Quintana Roo',
		lat: 20.21,
		lon: -87.47,
		property: 'villa',
		bedrooms: 2,
		beds: 2,
		baths: 2,
		guests: 4,
		nightly: 260,
		cleaning: 70,
		rating: 4.86,
		reviews: 64,
		publishedDaysAgo: 310,
		host: 'Mateo Quintero',
		hue: 160,
		amenities: ['wifi', 'pool']
	}
];

interface Palette {
	readonly sky: string;
	readonly skyLow: string;
	readonly far: string;
	readonly near: string;
	readonly house: string;
}

function palette(hue: number, shot: number): Palette {
	const shift = (shot * 14) % 60;
	const h = (hue + shift) % 360;
	return {
		sky: `hsl(${h} 70% 78%)`,
		skyLow: `hsl(${(h + 30) % 360} 80% 90%)`,
		far: `hsl(${(h + 20) % 360} 35% ${55 - shot * 3}%)`,
		near: `hsl(${(h + 40) % 360} 38% ${34 - shot * 2}%)`,
		house: `hsl(${(h + 180) % 360} 25% 94%)`
	};
}

function sceneSvg(seed: Seed, shot: number, width: number, height: number): string {
	const p = palette(seed.hue, shot);
	const horizon = height * (0.52 + (shot % 2) * 0.06);
	const houseW = width * (0.28 + shot * 0.03);
	const houseX = width * (0.18 + shot * 0.14);
	const houseH = height * 0.2;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky}"/><stop offset="1" stop-color="${p.skyLow}"/></linearGradient></defs>
<rect width="${width}" height="${height}" fill="url(#s)"/>
<circle cx="${width * (0.75 - shot * 0.1)}" cy="${height * 0.22}" r="${height * 0.07}" fill="#fff" opacity=".7"/>
<path d="M0 ${horizon} Q ${width * 0.25} ${horizon - height * 0.18} ${width * 0.5} ${horizon - height * 0.05} T ${width} ${horizon - height * 0.1} V ${height} H0Z" fill="${p.far}"/>
<path d="M0 ${horizon + height * 0.12} Q ${width * 0.4} ${horizon - height * 0.02} ${width} ${horizon + height * 0.08} V ${height} H0Z" fill="${p.near}"/>
<rect x="${houseX}" y="${horizon + height * 0.04}" width="${houseW}" height="${houseH}" fill="${p.house}"/>
<path d="M${houseX - 8} ${horizon + height * 0.04} L${houseX + houseW / 2} ${horizon - height * 0.07} L${houseX + houseW + 8} ${horizon + height * 0.04}Z" fill="${p.near}"/>
<rect x="${houseX + houseW * 0.42}" y="${horizon + height * 0.1}" width="${houseW * 0.16}" height="${houseH * 0.7}" fill="${p.far}"/>
</svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function mockPhotos(seed: Seed): unknown[] {
	return Array.from({ length: PHOTOS_PER_LISTING }, (_, position) => ({
		position,
		url: sceneSvg(seed, position, 1600, 1066),
		card_url: sceneSvg(seed, position, 800, 800),
		alt_text: `${seed.title}, photo ${position + 1}`
	}));
}

function mockListing(seed: Seed, index: number, now: number): unknown {
	const created = new Date(now - (seed.publishedDaysAgo + 30) * DAY_MS).toISOString();
	return {
		id: `${MOCK_PREFIX}${String(index + 1).padStart(2, '0')}`,
		title: seed.title,
		summary: `${seed.title} in ${seed.city}. Sample listing for design review.`,
		description: `A sample stay in ${seed.city}, ${seed.region}.\n\nThis listing is placeholder content so the home page and search results have realistic variety.`,
		property_type: seed.property,
		type: seed.room ? 'private_room' : 'entire_place',
		location: {
			city: seed.city,
			region: seed.region,
			latitude: seed.lat,
			longitude: seed.lon
		},
		price: {
			nightly_cents: seed.nightly * CENTS_PER_DOLLAR,
			cleaning_fee_cents: seed.cleaning * CENTS_PER_DOLLAR
		},
		rating: seed.rating === null ? null : { average: seed.rating, count: seed.reviews },
		host_name: seed.host,
		beds: seed.beds,
		bedrooms: seed.bedrooms,
		bathrooms: seed.baths,
		max_guests: seed.guests,
		minimum_nights: 2,
		amenities: seed.amenities,
		rules: [],
		rules_set: false,
		photos: mockPhotos(seed),
		published_at: new Date(now - seed.publishedDaysAgo * DAY_MS).toISOString(),
		created_at: created,
		check_in_time: '15:00',
		check_out_time: '11:00'
	};
}

export function isMockListingId(id: string): boolean {
	return id.startsWith(MOCK_PREFIX);
}

export function mockListings(now: number = Date.now()): unknown[] {
	return SEEDS.map((seed, index) => mockListing(seed, index, now));
}

export function findMockListing(id: string, now: number = Date.now()): unknown {
	return mockListings(now).find((listing) => readString(listing, 'id') === id) ?? null;
}
