const STORAGE_KEY = 'bg.auth.remembered';
const MASK_CHAR = '•';
const PHONE_VISIBLE_DIGITS = 4;

/**
 * @typedef {'email' | 'phone'} ContactKind
 * @typedef {Object} RememberedUser
 * @property {string} firstName
 * @property {string} avatarUrl
 * @property {string} masked
 * @property {ContactKind} kind
 */

/**
 * @param {string} email
 * @returns {string}
 */
export function maskEmail(email) {
	const at = email.lastIndexOf('@');
	if (at < 1) return email;
	return `${email.charAt(0)}${MASK_CHAR.repeat(3)}${email.slice(at)}`;
}

/**
 * @param {string} phone
 * @returns {string}
 */
export function maskPhone(phone) {
	const digits = phone.replace(/\D/g, '');
	if (digits.length < PHONE_VISIBLE_DIGITS) return phone;
	return `${MASK_CHAR.repeat(3)} ${MASK_CHAR.repeat(3)} ${digits.slice(-PHONE_VISIBLE_DIGITS)}`;
}

/**
 * @param {ContactKind} kind
 * @param {string} identifier
 * @returns {string}
 */
export function maskIdentifier(kind, identifier) {
	return kind === 'email' ? maskEmail(identifier) : maskPhone(identifier);
}

/**
 * @param {any} user
 * @returns {RememberedUser | null}
 */
export function rememberedFromUser(user) {
	const email = user?.primaryEmailAddress?.emailAddress;
	const phone = user?.primaryPhoneNumber?.phoneNumber;
	/** @type {ContactKind | null} */
	const kind = email ? 'email' : phone ? 'phone' : null;
	if (!kind) return null;
	return {
		firstName: String(user.firstName ?? '').trim(),
		avatarUrl: user.hasImage ? String(user.imageUrl ?? '') : '',
		masked: maskIdentifier(kind, kind === 'email' ? email : phone),
		kind
	};
}

/** @returns {RememberedUser | null} */
export function readRemembered() {
	try {
		const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
		if (!parsed || typeof parsed.masked !== 'string' || !parsed.masked) return null;
		if (parsed.kind !== 'email' && parsed.kind !== 'phone') return null;
		return {
			firstName: typeof parsed.firstName === 'string' ? parsed.firstName : '',
			avatarUrl: typeof parsed.avatarUrl === 'string' ? parsed.avatarUrl : '',
			masked: parsed.masked,
			kind: parsed.kind
		};
	} catch {
		return null;
	}
}

/** @param {RememberedUser} remembered */
export function writeRemembered(remembered) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(remembered));
	} catch {
		return;
	}
}

export function clearRemembered() {
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		return;
	}
}
