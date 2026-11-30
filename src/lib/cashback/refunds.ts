import { moneyBackName } from '../stays/cleaningFee.ts';
import type { CashbackMoney } from './types.ts';

export function cashbackUndelivered(money: Pick<CashbackMoney, 'cashbackRefund'>): boolean {
	return money.cashbackRefund === 'pending' || money.cashbackRefund === 'failed';
}

export function cashbackDeliveryNote(
	money: Pick<CashbackMoney, 'cashbackRefund' | 'settlement' | 'cleaningFee'>
): string {
	const name = moneyBackName(money.cleaningFee ?? 0).toLowerCase();
	if (money.cashbackRefund === 'failed') {
		return `Your ${name} did not reach your card. Our team has to send it another way.`;
	}
	if (money.cashbackRefund === 'pending' && money.settlement === 'settled') {
		return `Your ${name} is being sent to your card.`;
	}
	return '';
}
