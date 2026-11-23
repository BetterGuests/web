import type { CityArt, CityPlace } from '#lib/stays/types.ts';

export const PIN_ICON =
	'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z';

export const CITY_PLACES: readonly CityPlace[] = [
	{
		label: 'Anywhere in the US',
		value: '',
		tint: 'blue',
		icon: 'M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z'
	},
	{
		label: 'Sedona',
		value: 'Sedona',
		tint: 'coral',
		icon: 'M3 20h18M5 20v-6h3v-4h4V7h4v3h3v10'
	},
	{
		label: 'Scottsdale',
		value: 'Scottsdale',
		tint: 'green',
		icon: 'M10 21V6a2 2 0 0 1 4 0v15M10 15H8a2 2 0 0 1-2-2v-3M14 12h2a2 2 0 0 0 2-2V8M6 21h12'
	},
	{
		label: 'Paradise Valley',
		value: 'Paradise Valley',
		tint: 'amber',
		icon: 'M9 21V4l8 3.5L9 11M5 21h14'
	},
	{
		label: 'Lake Havasu City',
		value: 'Lake Havasu City',
		tint: 'teal',
		icon: 'M3 18h18M3 18v-5h18v5M6 18v-3a1.5 1.5 0 0 1 3 0v3M10.5 18v-3a1.5 1.5 0 0 1 3 0v3M15 18v-3a1.5 1.5 0 0 1 3 0v3M6 13V9h2v4M16 13V9h2v4'
	},
	{
		label: 'Flagstaff',
		value: 'Flagstaff',
		tint: 'green',
		icon: 'M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5'
	},
	{
		label: 'New York',
		value: 'New York',
		tint: 'blue',
		icon: 'M12 2v3M10.5 5h3l1 4h-5zM9 9h6v12H9zM3 21h18M5 21v-7h4M15 21v-5h4v5'
	},
	{
		label: 'Los Angeles',
		value: 'Los Angeles',
		tint: 'amber',
		icon: 'M3 21h18M8 21V11M8 11c-2-2-4-2-5-1M8 11c2-2 4-2 5-1M8 11c-1-2-1-4 0-5M8 11c1-2 2-4 4-4M20 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
	},
	{
		label: 'San Francisco',
		value: 'San Francisco',
		tint: 'coral',
		icon: 'M2 17h20M6 17V6M18 17V6M4 6h4M16 6h4M6 8c3 6 9 6 12 0M2 14c2 0 4-1 4-6M22 14c-2 0-4-1-4-6M9 17v-3M12 17v-3M15 17v-3'
	},
	{
		label: 'San Diego',
		value: 'San Diego',
		tint: 'teal',
		icon: 'M12 3v13l6-2zM12 5l-6 9h6M4 18h16l-2 3H6z'
	},
	{
		label: 'Seattle',
		value: 'Seattle',
		tint: 'green',
		icon: 'M12 3v4M8 7h8l-2 3h-4zM10 10l-1 11M14 10l1 11M9.5 15h5M7 21h10'
	},
	{
		label: 'Chicago',
		value: 'Chicago',
		tint: 'blue',
		icon: 'M3 21h18M5 21V11h4v10M9 21V6l3-3 3 3v15M15 21v-8h4v8'
	},
	{
		label: 'Miami',
		value: 'Miami',
		tint: 'coral',
		icon: 'M5 15a7 7 0 0 1 14 0M12 4v2M4.5 7l1.5 1.5M19.5 7 18 8.5M3 18c2 0 2-1.5 4.5-1.5S10 18 12 18s2.5-1.5 4.5-1.5S19 18 21 18M3 21c2 0 2-1.5 4.5-1.5S10 21 12 21s2.5-1.5 4.5-1.5S19 21 21 21'
	},
	{
		label: 'Austin',
		value: 'Austin',
		tint: 'amber',
		icon: 'M3 21h18M5 21v-6h14v6M7 15v-3h10v3M9 12a3 3 0 0 1 6 0M12 9V6l2-1-2-1.5'
	},
	{
		label: 'Nashville',
		value: 'Nashville',
		tint: 'amber',
		icon: 'M20 4l-6 6M17 4l3 3M13 8.5a3 3 0 0 0-4.2 0L8 9.3a3 3 0 0 0-2.5 3L4 14a3 3 0 1 0 6 6l1.7-1.5a3 3 0 0 0 3-2.5l.8-.8a3 3 0 0 0 0-4.2z'
	},
	{
		label: 'New Orleans',
		value: 'New Orleans',
		tint: 'teal',
		icon: 'M4 21V10h16v11M3 10h18M6 10V6h12v4M4 14h16M7 14v7M10 14v7M14 14v7M17 14v7'
	},
	{
		label: 'Las Vegas',
		value: 'Las Vegas',
		tint: 'coral',
		icon: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01'
	},
	{
		label: 'Denver',
		value: 'Denver',
		tint: 'blue',
		icon: 'M2 20l6-10 4 6 3-4 7 8zM8 10l2 3'
	},
	{
		label: 'Boston',
		value: 'Boston',
		tint: 'coral',
		icon: 'M12 2v3M10.5 5h3M10 5 9 10h6l-1-5M9 10v11M15 10v11M7 21h10M12 12.5a1.5 1.5 0 0 1 0 3'
	},
	{
		label: 'Washington',
		value: 'Washington',
		tint: 'blue',
		icon: 'M12 3l2 3v13h-4V6zM8 21h8M6 19h12'
	},
	{
		label: 'Honolulu',
		value: 'Honolulu',
		tint: 'teal',
		icon: 'M3 17l5-7 3 3 4-8 6 12zM3 21c2 0 2-1 4.5-1S10 21 12 21s2.5-1 4.5-1S19 21 21 21'
	}
];

export function artFor(name: string): CityArt {
	const match = CITY_PLACES.find(
		(place) => place.value.length > 0 && place.value.toLowerCase() === name.toLowerCase()
	);
	return match ?? { icon: PIN_ICON, tint: 'blue' };
}
