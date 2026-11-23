import { redirect } from '@sveltejs/kit';
import { WISHLISTS_HASH } from '#lib/stays/wishlistRoutes.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => redirect(307, `/account${WISHLISTS_HASH}`);
