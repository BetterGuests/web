import { browser } from '$app/env';
import { apiWebSocketUrl, authToken } from '#lib/api/api.ts';
import { reconnectDelay } from '#lib/api/backoff.ts';
import { isRecord } from '#lib/api/json.ts';

export interface RealtimeFrame {
	readonly type: string;
	readonly data?: unknown;
}

type Listener = (frame: RealtimeFrame) => void;

const READY_TIMEOUT_MS = 15_000;

export const realtime = $state({ connected: false });

let listeners: Listener[] = [];
let socket: WebSocket | null = null;
let connecting = false;
let attempts = 0;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
let wakeListenersAdded = false;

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
	const delay = reconnectDelay(attempts, Math.random());
	attempts += 1;
	reconnectTimer = setTimeout(() => {
		reconnectTimer = undefined;
		void connect();
	}, delay);
}

function reconnectNow(): void {
	if (listeners.length === 0 || socket || connecting) return;
	if (document.visibilityState !== 'visible' || !navigator.onLine) return;
	clearTimeout(reconnectTimer);
	reconnectTimer = undefined;
	attempts = 0;
	void connect();
}

function listenForWake(): void {
	if (wakeListenersAdded) return;
	wakeListenersAdded = true;
	window.addEventListener('online', reconnectNow);
	document.addEventListener('visibilitychange', reconnectNow);
}

function hasSocket(): boolean {
	return socket !== null;
}

async function connect(): Promise<void> {
	if (!browser || socket || connecting || listeners.length === 0) return;
	connecting = true;
	let token: string | null;
	try {
		token = await authToken();
	} finally {
		connecting = false;
	}
	if (hasSocket()) return;
	if (!token || listeners.length === 0) {
		scheduleReconnect();
		return;
	}
	const opened = new WebSocket(apiWebSocketUrl('/api/v1/realtime'));
	socket = opened;
	const readyTimer = setTimeout(() => {
		if (socket === opened && !realtime.connected) opened.close();
	}, READY_TIMEOUT_MS);
	opened.onopen = () => {
		opened.send(JSON.stringify({ type: 'auth', token }));
	};
	opened.onmessage = (event: MessageEvent<unknown>) => {
		if (socket !== opened || typeof event.data !== 'string') return;
		const frame = parseFrame(event.data);
		if (!frame) return;
		if (frame.type === 'ready') {
			clearTimeout(readyTimer);
			attempts = 0;
			realtime.connected = true;
		}
		dispatch(frame);
	};
	opened.onclose = () => {
		clearTimeout(readyTimer);
		if (socket !== opened) return;
		socket = null;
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

export function sendRealtime(type: string, data: unknown): boolean {
	const open = socket;
	if (open?.readyState !== WebSocket.OPEN || !realtime.connected) return false;
	try {
		open.send(JSON.stringify({ type, data }));
		return true;
	} catch {
		return false;
	}
}

export function subscribeRealtime(listener: Listener): () => void {
	listeners = [...listeners, listener];
	if (browser) listenForWake();
	void connect();
	return () => {
		listeners = listeners.filter((existing) => existing !== listener);
		if (listeners.length === 0) disconnect();
	};
}
