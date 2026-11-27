import { createContext } from 'svelte';
import type { Conversation } from '#lib/api/messages.ts';

export interface Inbox {
	refresh: () => Promise<void>;
	find: (id: string) => Conversation | undefined;
}

export const [getInbox, setInbox] = createContext<Inbox>();
