export const CLUSTER_RADIUS_PX = 48;
export const CLUSTER_COUNT_CAP = 99;

/**
 * @param {number} count
 * @returns {string}
 */
export function clusterLabel(count) {
	return count > CLUSTER_COUNT_CAP ? `${CLUSTER_COUNT_CAP}+` : String(count);
}

/**
 * @param {{id: string, x: number, y: number, lat: number, lon: number}[]} points
 * @param {number} [radius]
 * @returns {{ids: string[], lat: number, lon: number}[]}
 */
export function clusterPoints(points, radius = CLUSTER_RADIUS_PX) {
	/** @type {{ids: string[], x: number, y: number, lat: number, lon: number}[]} */
	const groups = [];
	for (const point of points) {
		const home = groups.find((group) => Math.hypot(group.x - point.x, group.y - point.y) <= radius);
		if (!home) {
			groups.push({ ids: [point.id], x: point.x, y: point.y, lat: point.lat, lon: point.lon });
			continue;
		}
		const size = home.ids.length;
		home.ids.push(point.id);
		home.x = (home.x * size + point.x) / (size + 1);
		home.y = (home.y * size + point.y) / (size + 1);
		home.lat = (home.lat * size + point.lat) / (size + 1);
		home.lon = (home.lon * size + point.lon) / (size + 1);
	}
	return groups.map(({ ids, lat, lon }) => ({ ids, lat, lon }));
}
