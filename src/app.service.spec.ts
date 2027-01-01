import { Test, TestingModule } from '@nestjs/testing';
import { AppService } from './app.service';
import { MaringaStore } from './store';
import { EventsGateway } from './events.gateway';
import { StellarService } from './stellar.service';

describe('AppService', () => {
  let service: AppService;
  let postedEntries: Array<{
    description: string;
    correlationId: string;
    lines: Array<{
      accountId: string;
      amount: number;
      type: 'DEBIT' | 'CREDIT';
    }>;
  }>;

  beforeEach(async () => {
    postedEntries = [];
    const wallets = new Map<string, any>([
      [
        'w_treasury_main',
        {
          id: 'w_treasury_main',
          organizationId: 'org_chidi',
          type: 'TREASURY',
          name: 'Main Treasury',
          availableBalance: { USDC: 1000 },
          reservedBalance: { USDC: 0 },
        },
      ],
      [
        'w_supplier_882',
        {
          id: 'w_supplier_882',
          organizationId: 'org_chidi',
          type: 'SETTLEMENT',
          name: 'Supplier Wallet',
          availableBalance: { USDC: 0 },
          reservedBalance: { USDC: 0 },
        },
      ],
    ]);

    const accounts = [
      { id: 'acc_treasury_usdc', code: '1000-TREASURY-USDC', currency: 'USDC' },
      { id: 'acc_supplier_usdc', code: '1000-SUPPLIER-USDC', currency: 'USDC' },
    ];

    const mockStore = {
      walletRepo: {
        findOne: jest.fn(({ where: { id } }) =>
          Promise.resolve(wallets.get(id) ?? null),
        ),
      },
      accountRepo: {
        find: jest.fn(() => Promise.resolve(accounts)),
      },
      postJournalEntry: jest.fn(
        (
          description: string,
          correlationId: string,
          lines: Array<{
            accountId: string;
            amount: number;
            type: 'DEBIT' | 'CREDIT';
          }>,
        ) => {
          postedEntries.push({ description, correlationId, lines });
          return Promise.resolve({
            id: 'je_test_1',
            description,
            correlationId,
            lines,
          });
        },
      ),
    };

    const mockGateway = { emitEvent: jest.fn() };
    const mockStellar = {
      distributeRevenue: jest.fn().mockResolvedValue({
        txHash: null,
        status: 'skipped_unconfigured',
        contractId: 'CC3YJ6BAEM2EOMCOYX3UVY3DNNQ26PDA7N5KXMWRTS7HD4CWNCGZH7JM',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: MaringaStore, useValue: mockStore },
        { provide: EventsGateway, useValue: mockGateway },
        { provide: StellarService, useValue: mockStellar },
      ],
    }).compile();

    service = module.get<AppService>(AppService);
  });

  it('posts balanced double-entry debit/credit lines on internalTransfer', async () => {
    const entry = await service.internalTransfer(
      'w_treasury_main',
      'w_supplier_882',
      250,
      'USDC',
    );

    expect(entry.id).toBe('je_test_1');
    expect(postedEntries).toHaveLength(1);

    const lines = postedEntries[0].lines;
    const totalDebits = lines
      .filter((l) => l.type === 'DEBIT')
      .reduce((acc, l) => acc + l.amount, 0);
    const totalCredits = lines
      .filter((l) => l.type === 'CREDIT')
      .reduce((acc, l) => acc + l.amount, 0);

    expect(totalDebits).toBe(250);
    expect(totalCredits).toBe(250);
    expect(totalDebits).toEqual(totalCredits);
  });

  it('rejects internalTransfer when source wallet has insufficient funds', async () => {
    await expect(
      service.internalTransfer(
        'w_treasury_main',
        'w_supplier_882',
        5000,
        'USDC',
      ),
    ).rejects.toThrow('Insufficient funds in source wallet.');
  });
});
