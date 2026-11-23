const MONTH_NAMES = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec'
];

export const FLEX_OPTIONS = [
	{ value: 'exact', label: 'Exact dates' },
	{ value: '1', label: '± 1 day' },
	{ value: '2', label: '± 2 days' },
	{ value: '3', label: '± 3 days' },
	{ value: '7', label: '± 7 days' }
];

export const STAY_LENGTHS = [
	{ value: 'weekend', label: 'Weekend' },
	{ value: 'week', label: 'Week' },
	{ value: 'month', label: 'Month' }
];

export const GUEST_KINDS = [
	{ key: 'adults', label: 'Adults', hint: '13 or older', min: 0 },
	{ key: 'children', label: 'Children', hint: '2 to 12', min: 0 },
	{ key: 'infants', label: 'Infants', hint: 'Under 2', min: 0 },
	{ key: 'pets', label: 'Pets', hint: 'Service animals welcome', min: 0 }
];

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const formatDay = (date) => `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function createSearch() {
	const today = startOfDay(new Date());

	const state = $state({
		open: null,
		where: '',
		dateMode: 'dates',
		start: null,
		end: null,
		flex: 'exact',
		stayLength: 'weekend',
		anyMonths: [],
		guests: { adults: 0, children: 0, infants: 0, pets: 0 }
	});

	const whenText = $derived.by(() => {
		if (state.dateMode === 'flex') {
			const length = STAY_LENGTHS.find((item) => item.value === state.stayLength).label;
			const months = state.anyMonths.map((index) => MONTH_NAMES[index]).join(', ');
			return months ? `A ${length.toLowerCase()} in ${months}` : `A ${length.toLowerCase()}`;
		}
		if (!state.start) return '';
		const range = state.end ? `${formatDay(state.start)} – ${formatDay(state.end)}` : formatDay(state.start);
		return state.flex === 'exact' ? range : `${range} (± ${state.flex})`;
	});

	const guestCount = $derived(state.guests.adults + state.guests.children);

	const whoText = $derived.by(() => {
		const { infants, pets } = state.guests;
		if (!guestCount && !infants && !pets) return '';
		const parts = [];
		if (guestCount) parts.push(plural(guestCount, 'guest'));
		if (infants) parts.push(plural(infants, 'infant'));
		if (pets) parts.push(plural(pets, 'pet'));
		return parts.join(', ');
	});

	function openPanel(name) {
		state.open = name;
	}

	function closePanel() {
		state.open = null;
	}

	function toggleMonth(index) {
		state.anyMonths = state.anyMonths.includes(index)
			? state.anyMonths.filter((value) => value !== index)
			: [...state.anyMonths, index];
	}

	function stepGuests(key, delta) {
		const kind = GUEST_KINDS.find((item) => item.key === key);
		state.guests[key] = Math.max(kind.min, state.guests[key] + delta);
	}

	function clearAll() {
		state.where = '';
		state.start = null;
		state.end = null;
		state.flex = 'exact';
		state.dateMode = 'dates';
		state.stayLength = 'weekend';
		state.anyMonths = [];
		state.guests = { adults: 0, children: 0, infants: 0, pets: 0 };
	}

	function pickPlace(place) {
		state.where = place;
		state.open = 'when';
	}

	function advanceFromWhere(event) {
		if (event.key !== 'Enter') return;
		const next = !whenText ? 'when' : !whoText ? 'who' : null;
		if (!next) return;
		event.preventDefault();
		state.open = next;
	}

	return {
		state,
		get whenText() {
			return whenText;
		},
		get whoText() {
			return whoText;
		},
		openPanel,
		closePanel,
		toggleMonth,
		stepGuests,
		pickPlace,
		advanceFromWhere,
		clearAll
	};
}

export function buildMonth(year, month) {
	const first = new Date(year, month, 1);
	const length = new Date(year, month + 1, 0).getDate();
	const cells = [];
	for (let index = 0; index < first.getDay(); index += 1) cells.push(null);
	for (let day = 1; day <= length; day += 1) cells.push(new Date(year, month, day));
	return {
		name: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
		cells
	};
}

export const MONTH_TILES = MONTH_NAMES.slice(0, 12).map((label, index) => ({ label, index }));
