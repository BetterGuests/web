import { BUNDLE_AMOUNT, BUNDLE_COUNT } from './constants.ts';

export interface PreviewTask {
	readonly label: string;
	readonly image: string;
	readonly step: number;
}

export interface PreviewRoom {
	readonly amount: number;
	readonly name: string;
	readonly icon: string;
	readonly tasks: readonly PreviewTask[];
}

const ROOMS = [
	{
		name: 'Kitchen',
		icon: 'amenity-dishes',
		tasks: [
			{ label: 'Dishwasher', image: 'task-dishwasher' },
			{ label: 'Counters', image: 'task-wipe-counters' }
		]
	},
	{
		name: 'Beds and towels',
		icon: 'bed',
		tasks: [
			{ label: 'Strip beds', image: 'task-strip-bed' },
			{ label: 'Laundry', image: 'task-washing-machine' }
		]
	},
	{
		name: 'Lock-up',
		icon: 'key',
		tasks: [
			{ label: 'Trash', image: 'task-take-out-trash' },
			{ label: 'Lights off', image: 'task-light-switch' },
			{ label: 'Unplug', image: 'task-unplug' }
		]
	}
];

const OFFER_ART: Readonly<Record<string, { icon: string; image: string }>> = {
	kitchen: { icon: 'amenity-dishes', image: 'kitchen' },
	beds_towels: { icon: 'bed', image: 'task-strip-bed' },
	lock_up: { icon: 'key', image: 'task-take-out-trash' }
};

const OTHER_ART = { icon: 'key', image: 'kitchen' };

const CHORE_ART: ReadonlyMap<string, string> = new Map([
	['Run the dishwasher', 'task-dishwasher'],
	['Empty the fridge', 'task-fridge'],
	['Wipe the counters', 'task-wipe-counters'],
	['Strip the beds', 'task-strip-bed'],
	['Towels in the hamper', 'task-towel-hamper'],
	['Take out the trash', 'task-take-out-trash'],
	['Lights off, thermostat 72°', 'task-thermostat']
]);

type RoomSource = Omit<PreviewRoom, 'tasks'> & {
	readonly tasks: readonly Omit<PreviewTask, 'step'>[];
};

function numbered(rooms: readonly RoomSource[]): PreviewRoom[] {
	let step = 0;
	return rooms.map((room) => ({
		...room,
		tasks: room.tasks.map((task) => ({ ...task, step: ++step }))
	}));
}

export function previewRooms(
	offer?: readonly {
		readonly key: string;
		readonly label: string;
		readonly amount: number;
		readonly chores: readonly string[];
	}[]
): readonly PreviewRoom[] {
	if (!offer) return PREVIEW_ROOMS;
	return numbered(
		offer.map((group) => {
			const art = OFFER_ART[group.key] ?? OTHER_ART;
			return {
				name: group.label,
				icon: art.icon,
				amount: group.amount,
				tasks: group.chores.map((label) => ({ label, image: CHORE_ART.get(label) ?? art.image }))
			};
		})
	);
}

export const PREVIEW_ROOMS: readonly PreviewRoom[] = numbered(
	ROOMS.map((room) => ({ ...room, amount: BUNDLE_AMOUNT }))
);

export const PREVIEW_STEPS = PREVIEW_ROOMS.flatMap((room) => room.tasks).length;

export const PREVIEW_MAX_BACK = BUNDLE_AMOUNT * BUNDLE_COUNT;

export function isRoomEarned(room: PreviewRoom, checkedSteps: number): boolean {
	return room.tasks.every((task) => task.step <= checkedSteps);
}
