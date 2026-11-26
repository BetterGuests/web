import { BUNDLE_AMOUNT, BUNDLE_COUNT } from './constants.ts';

export interface PreviewTask {
	readonly label: string;
	readonly image: string;
	readonly step: number;
}

export interface PreviewRoom {
	readonly name: string;
	readonly icon: string;
	readonly tasks: readonly PreviewTask[];
}

const ROOMS = [
	{
		name: 'Kitchen',
		icon: 'amenity-dishes',
		tasks: [
			{ label: 'Dishwasher', image: 'kitchen' },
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

function numbered(): PreviewRoom[] {
	let step = 0;
	return ROOMS.map((room) => ({
		name: room.name,
		icon: room.icon,
		tasks: room.tasks.map((task) => ({ ...task, step: ++step }))
	}));
}

export const PREVIEW_ROOMS: readonly PreviewRoom[] = numbered();

export const PREVIEW_STEPS = PREVIEW_ROOMS.flatMap((room) => room.tasks).length;

export const PREVIEW_MAX_BACK = BUNDLE_AMOUNT * BUNDLE_COUNT;

export function isRoomEarned(room: PreviewRoom, checkedSteps: number): boolean {
	return room.tasks.every((task) => task.step <= checkedSteps);
}
