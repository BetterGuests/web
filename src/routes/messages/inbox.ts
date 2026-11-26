import { createContext } from 'svelte';

export interface Inbox {
	refresh: () => Promise<void>;
}

export const [getInbox, setInbox] = createContext<Inbox>();
