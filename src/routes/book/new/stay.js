const MS_PER_NIGHT = 24 * 60 * 60 * 1000;

/**
 * @param {string} isoDate
 * @returns {Date}
 */
function parseDay(isoDate) {
	const [year, month, day] = isoDate.split('-').map(Number);
	return new Date(Date.UTC(year, month - 1, day));
}

/**
 * @param {string} isoDate
 * @returns {string}
 */
function formatDay(isoDate) {
	return parseDay(isoDate).toLocaleDateString('en-US', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
}

/**
 * @param {string} start
 * @param {string} end
 * @returns {{ checkIn: string, checkOut: string, nights: string }}
 */
export function describeStay(start, end) {
	const count = Math.round((parseDay(end).getTime() - parseDay(start).getTime()) / MS_PER_NIGHT);
	return {
		checkIn: formatDay(start),
		checkOut: formatDay(end),
		nights: `${count} ${count === 1 ? 'night' : 'nights'}`
	};
}
