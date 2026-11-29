// Headers every page response carries. They don't restrict which scripts may
// run (a full Content Security Policy needs testing against Stripe, VGS,
// Persona and Tawk first); they stop other sites framing our pages
// (clickjacking), stop content-type sniffing and limit referrer leaks.

const ALWAYS: Readonly<Record<string, string>> = {
	'content-security-policy': "frame-ancestors 'none'",
	'x-frame-options': 'DENY',
	'x-content-type-options': 'nosniff',
	'referrer-policy': 'strict-origin-when-cross-origin'
};

const HTTPS_ONLY: Readonly<Record<string, string>> = {
	'strict-transport-security': 'max-age=31536000; includeSubDomains'
};

export function securityHeaders(options: { dev: boolean }): Record<string, string> {
	return options.dev ? { ...ALWAYS } : { ...ALWAYS, ...HTTPS_ONLY };
}

export function withSecurityHeaders(response: Response, options: { dev: boolean }): Response {
	const target = hasMutableHeaders(response) ? response : copyOf(response);
	for (const [name, value] of Object.entries(securityHeaders(options))) {
		if (!target.headers.has(name)) target.headers.set(name, value);
	}
	return target;
}

// A Response returned straight from fetch() has read-only headers; setting one
// throws, so such responses are copied instead.
function hasMutableHeaders(response: Response): boolean {
	try {
		response.headers.set(
			'x-content-type-options',
			response.headers.get('x-content-type-options') ?? 'nosniff'
		);
		return true;
	} catch {
		return false;
	}
}

function copyOf(response: Response): Response {
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers: new Headers(response.headers)
	});
}
