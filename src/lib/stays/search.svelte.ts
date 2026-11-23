import { monthName } from '#lib/stays/calendar.ts';
import type {
	FlexOption,
	GuestKey,
	GuestKind,
	Guests,
	Search,
	SearchPanel,
	SearchState
} from '#lib/stays/types.ts';

export const FLEX_OPTIONS: readonly FlexOption[] = [
	{ value: 'exact', label: 'Exact dates' },
	{ value: '1', label: '± 1 day' },
	{ value: '2', label: '± 2 days' },
	{ value: '3', label: '± 3 days' },
	{ value: '7', label: '± 7 days' }
];

export const STAY_LENGTHS: readonly FlexOption[] = [
	{ value: 'weekend', label: 'Weekend' },
	{ value: 'week', label: 'Week' },
	{ value: 'month', label: 'Month' }
];

export const GUEST_KINDS: readonly GuestKind[] = [
	{ key: 'adults', label: 'Adults', hint: '13 or older', min: 0 },
	{ key: 'children', label: 'Children', hint: '2 to 12', min: 0 },
	{ key: 'infants', label: 'Infants', hint: 'Under 2', min: 0 },
	{ key: 'pets', label: 'Pets', hint: 'Service animals welcome', min: 0 }
];

const formatDay = (date: Date): string => `${monthName(date.getMonth())} ${date.getDate()}`;
const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;
const emptyGuests = (): Guests => ({ adults: 0, children: 0, infants: 0, pets: 0 });

export function createSearch(): Search {
	const state: SearchState = $state({
		open: null,
		where: '',
		dateMode: 'dates',
		start: null,
		end: null,
		flex: 'exact',
		stayLength: 'weekend',
		anyMonths: [],
		guests: emptyGuests()
	});

	const whenText = $derived.by(() => {
		if (state.dateMode === 'flex') {
			const length = STAY_LENGTHS.find((item) => item.value === state.stayLength)?.label ?? '';
			const months = state.anyMonths.map(monthName).join(', ');
			return months ? `A ${length.toLowerCase()} in ${months}` : `A ${length.toLowerCase()}`;
		}
		if (!state.start) return '';
		const range = state.end
			? `${formatDay(state.start)} – ${formatDay(state.end)}`
			: formatDay(state.start);
		return state.flex === 'exact' ? range : `${range} (± ${state.flex})`;
	});

	const guestCount = $derived(state.guests.adults + state.guests.children);

	const whoText = $derived.by(() => {
		const { infants, pets } = state.guests;
		if (!guestCount && !infants && !pets) return '';
		const parts: string[] = [];
		if (guestCount) parts.push(plural(guestCount, 'guest'));
		if (infants) parts.push(plural(infants, 'infant'));
		if (pets) parts.push(plural(pets, 'pet'));
		return parts.join(', ');
	});

	function openPanel(name: SearchPanel): void {
		state.open = name;
	}

	function closePanel(): void {
		state.open = null;
	}

	function toggleMonth(index: number): void {
		state.anyMonths = state.anyMonths.includes(index)
			? state.anyMonths.filter((value) => value !== index)
			: [...state.anyMonths, index];
	}

	function stepGuests(key: GuestKey, delta: number): void {
		const min = GUEST_KINDS.find((item) => item.key === key)?.min ?? 0;
		state.guests[key] = Math.max(min, state.guests[key] + delta);
	}

	function clearAll(): void {
		state.where = '';
		state.start = null;
		state.end = null;
		state.flex = 'exact';
		state.dateMode = 'dates';
		state.stayLength = 'weekend';
		state.anyMonths = [];
		state.guests = emptyGuests();
	}

	function pickPlace(place: string): void {
		state.where = place;
		state.open = 'when';
	}

	function advanceFromWhere(event: KeyboardEvent): void {
		if (event.key !== 'Enter') return;
		const next: SearchPanel | null = !whenText ? 'when' : !whoText ? 'who' : null;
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
