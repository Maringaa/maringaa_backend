import { StellarService } from './stellar.service';

describe('StellarService', () => {
  const originalSecret = process.env.STELLAR_SETTLEMENT_SECRET_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.STELLAR_SETTLEMENT_SECRET_KEY;
  });

  afterAll(() => {
    if (originalSecret !== undefined) {
      process.env.STELLAR_SETTLEMENT_SECRET_KEY = originalSecret;
    } else {
      delete process.env.STELLAR_SETTLEMENT_SECRET_KEY;
    }
  });

  it('skips live submission when STELLAR_SETTLEMENT_SECRET_KEY is not configured', async () => {
    const service = new StellarService();
    const res = await service.distributeRevenue(100);

    expect(res.status).toBe('skipped_unconfigured');
    expect(res.txHash).toBeNull();
    expect(res.contractId).toBe(
      'CC3YJ6BAEM2EOMCOYX3UVY3DNNQ26PDA7N5KXMWRTS7HD4CWNCGZH7JM',
    );
  });

  it('returns latestLedger from Soroban RPC when getNetworkInfo succeeds', async () => {
    const service = new StellarService();
    jest.spyOn(service as any, 'getRpcServer').mockResolvedValue({
      getLatestLedger: jest.fn().mockResolvedValue({ sequence: 987654 }),
    });

    const info = await service.getNetworkInfo();

    expect(info.latestLedger).toBe(987654);
    expect(info.escrowContractId).toBe(
      'CA2FBFRN6Y2WUFCYTN43URSLTOQEULCO65TFEUWD4HMJQCARDEUJYKDD',
    );
  });

  it('returns null latestLedger when Soroban RPC is unreachable', async () => {
    const service = new StellarService();
    jest.spyOn(service as any, 'getRpcServer').mockResolvedValue({
      getLatestLedger: jest.fn().mockRejectedValue(new Error('RPC timeout')),
    });

    const info = await service.getNetworkInfo();

    expect(info.latestLedger).toBeNull();
  });
});
