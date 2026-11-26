const POPULAR_LISTINGS = '/api/v1/admin/listings/popular';

export function popularListingsPath(cities: readonly string[] = []): string {
	const query = new URLSearchParams(cities.map((city) => ['city', city])).toString();
	return query ? `${POPULAR_LISTINGS}?${query}` : POPULAR_LISTINGS;
}
