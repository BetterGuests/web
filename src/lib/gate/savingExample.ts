import { BUNDLE_AMOUNT, maxBackFor } from '../cashback/constants.ts';

export const EXAMPLE_STAY_DOLLARS = 300;
export const EXAMPLE_BACK_DOLLARS = Math.min(BUNDLE_AMOUNT, maxBackFor(EXAMPLE_STAY_DOLLARS));
export const EXAMPLE_PERCENT = Math.round((EXAMPLE_BACK_DOLLARS / EXAMPLE_STAY_DOLLARS) * 100);
