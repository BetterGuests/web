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
