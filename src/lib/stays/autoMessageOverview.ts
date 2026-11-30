import type { AutoMessage, AutoMessageOverview } from '../api/autoMessages.ts';

type Change = (overview: AutoMessageOverview) => AutoMessageOverview;

export function withSaved(saved: AutoMessage): Change {
	return (overview) => {
		const known = overview.messages.some((message) => message.id === saved.id);
		if (!known) {
			return {
				...overview,
				messages: [...overview.messages, saved],
				suggestions: overview.suggestions.filter((draft) => draft.trigger !== saved.trigger)
			};
		}
		const messages = overview.messages.map((message) =>
			message.id === saved.id ? saved : message
		);
		return { ...overview, messages };
	};
}

export function withoutMessage(messageId: string): Change {
	return (overview) => ({
		...overview,
		messages: overview.messages.filter((message) => message.id !== messageId)
	});
}

export async function overviewAfter(
	current: AutoMessageOverview,
	change: Change,
	reload: () => Promise<AutoMessageOverview>
): Promise<AutoMessageOverview> {
	return change(await reload().catch(() => current));
}
