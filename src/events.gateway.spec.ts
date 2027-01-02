import { EventsGateway } from './events.gateway';

describe('EventsGateway', () => {
  it('emits event payloads when Socket.IO server is attached', () => {
    const gateway = new EventsGateway();
    const emit = jest.fn();
    gateway.server = { emit } as any;

    gateway.emitEvent('wallet.balance.funded', {
      walletId: 'w_settlement_main',
      amount: '500',
    });

    expect(emit).toHaveBeenCalledWith('wallet.balance.funded', {
      walletId: 'w_settlement_main',
      amount: '500',
    });
  });

  it('does not throw when Socket.IO server is not initialized', () => {
    const gateway = new EventsGateway();

    expect(() =>
      gateway.emitEvent('escrow.contract.created', { escrowId: 'esc_1' }),
    ).not.toThrow();
  });
});
