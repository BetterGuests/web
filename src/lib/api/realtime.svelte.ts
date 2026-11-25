import { browser } from '$app/env';
import { apiWebSocketUrl, authToken } from '#lib/api/api.ts';
import { isRecord } from '#lib/api/json.ts';

export interface RealtimeFrame {
	readonly type: string;
	readonly data?: unknown;
}

type Listener = (frame: RealtimeFrame) => void;

const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 30_000;

export const realtime = $state({ connected: false });

let listeners: Listener[] = [];
let socket: WebSocket | null = null;
let attempts = 0;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

function dispatch(frame: RealtimeFrame): void {
	for (const listener of listeners) listener(frame);
}

function parseFrame(text: string): RealtimeFrame | null {
	try {
		const parsed: unknown = JSON.parse(text);
		if (!isRecord(parsed) || typeof parsed.type !== 'string') return null;
		return { type: parsed.type, data: parsed.data };
	} catch {
		return null;
	}
}

function scheduleReconnect(): void {
	if (listeners.length === 0 || reconnectTimer) return;
	const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** attempts);
	attempts += 1;
	reconnectTimer = setTimeout(() => {
		reconnectTimer = undefined;
		void connect();
	}, delay);
}

async function connect(): Promise<void> {
	if (!browser || socket || listeners.length === 0) return;
	const token = await authToken();
	if (!token || listeners.length === 0) {
		scheduleReconnect();
		return;
	}
	const opened = new WebSocket(apiWebSocketUrl('/api/v1/realtime'));
	socket = opened;
	opened.onopen = () => {
		opened.send(JSON.stringify({ type: 'auth', token }));
	};
	opened.onmessage = (event: MessageEvent<unknown>) => {
		if (typeof event.data !== 'string') return;
		const frame = parseFrame(event.data);
		if (!frame) return;
		if (frame.type === 'ready') {
			attempts = 0;
			realtime.connected = true;
		}
		dispatch(frame);
	};
	opened.onclose = () => {
		if (socket === opened) socket = null;
		realtime.connected = false;
		scheduleReconnect();
	};
}

function disconnect(): void {
	clearTimeout(reconnectTimer);
	reconnectTimer = undefined;
	attempts = 0;
	const closing = socket;
	socket = null;
	realtime.connected = false;
	closing?.close();
}

export function subscribeRealtime(listener: Listener): () => void {
	listeners = [...listeners, listener];
	void connect();
	return () => {
		listeners = listeners.filter((existing) => existing !== listener);
		if (listeners.length === 0) disconnect();
	};
}
