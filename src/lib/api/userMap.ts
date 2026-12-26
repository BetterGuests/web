import { apiParsed } from '#lib/api/api.ts';
import {
	readArray,
	readBoolean,
	readField,
	readNumber,
	readOptionalString,
	readString
} from '#lib/api/json.ts';
import type { ActivityDay, MapMember, MemberEvent, UserMapSummary } from '#lib/admin/userMap.ts';

function parseMember(raw: unknown): MapMember {
	return {
		id: readString(raw, 'id'),
		accountId: readString(raw, 'account_id'),
		name: readString(raw, 'name'),
		imageUrl: readString(raw, 'image_url'),
		city: readString(raw, 'city'),
		country: readString(raw, 'country'),
		joinedAt: readString(raw, 'joined_at'),
		lastActiveAt: readOptionalString(raw, 'last_active_at') ?? null,
		signIns30d: readNumber(raw, 'sign_ins_30d'),
		hasHistory: readField(raw, 'has_history') !== false
	};
}

function parseEvent(raw: unknown): MemberEvent {
	return {
		kind: readString(raw, 'kind') === 'joined' ? 'joined' : 'signed_in',
		at: readString(raw, 'at'),
		memberId: readString(raw, 'member_id'),
		name: readString(raw, 'name'),
		city: readString(raw, 'city'),
		country: readString(raw, 'country'),
		device: readString(raw, 'device'),
		browser: readString(raw, 'browser')
	};
}

function parseDay(raw: unknown): ActivityDay {
	return {
		date: readString(raw, 'date'),
		active: readNumber(raw, 'active')
	};
}

function parseSummary(raw: unknown): UserMapSummary {
	return {
		total: readNumber(raw, 'total'),
		active7d: readNumber(raw, 'active_7d'),
		joined30d: readNumber(raw, 'joined_30d'),
		unplaced: readNumber(raw, 'unplaced'),
		truncated: readBoolean(raw, 'truncated'),
		readAt: readString(raw, 'read_at'),
		members: readArray(raw, 'members').map(parseMember),
		events: readArray(raw, 'events').map(parseEvent),
		days: readArray(raw, 'days').map(parseDay)
	};
}

export function loadUserMap(): Promise<UserMapSummary> {
	return apiParsed('/api/v1/admin/user-map', {}, parseSummary);
}
