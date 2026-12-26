import { dev } from '$app/env';
import { HOSPITABLE_API_TOKEN } from '$app/env/private';
import { devCheckoutQuote, devPropertyReply } from '#lib/server/hospitableDevQuote.ts';
import type { RequestHandler } from './$types';

const setup = () => ({ dev, token: HOSPITABLE_API_TOKEN, fetch: globalThis.fetch });

export const GET: RequestHandler = ({ url }) => devPropertyReply(url, setup());

export const POST: RequestHandler = ({ request, url }) => devCheckoutQuote(request, url, setup());
