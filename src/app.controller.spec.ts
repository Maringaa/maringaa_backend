import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MaringaStore } from './store';
import { StellarService } from './stellar.service';

describe('AppController', () => {
  let appController: AppController;
  let appService: AppService;

  beforeEach(async () => {
    const mockAppService = {
      login: jest.fn().mockResolvedValue({ success: true, token: 'mock' }),
    };
    const mockMaringaStore = {
      idempotencyRepo: {
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockReturnValue({}),
        save: jest.fn().mockResolvedValue({}),
      },
    };

    const mockStellarService = {
      getNetworkInfo: jest.fn().mockResolvedValue({
        rpcUrl: 'https://soroban-testnet.stellar.org',
        escrowContractId:
          'CA2FBFRN6Y2WUFCYTN43URSLTOQEULCO65TFEUWD4HMJQCARDEUJYKDD',
        splitterContractId:
          'CC3YJ6BAEM2EOMCOYX3UVY3DNNQ26PDA7N5KXMWRTS7HD4CWNCGZH7JM',
        latestLedger: 12345,
      }),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: AppService, useValue: mockAppService },
        { provide: MaringaStore, useValue: mockMaringaStore },
        { provide: StellarService, useValue: mockStellarService },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
    appService = app.get<AppService>(AppService);
  });

  describe('auth/login', () => {
    it('should call login service', async () => {
      const result = await appController.login({ email: 'chidi@wholesale.ng' });
      expect(result).toEqual({ success: true, token: 'mock' });
      expect(appService.login).toHaveBeenCalledWith('chidi@wholesale.ng');
    });
  });

  describe('stellar/network', () => {
    it('should return Soroban network info', async () => {
      const result = await appController.getStellarNetwork();
      expect(result.rpcUrl).toBe('https://soroban-testnet.stellar.org');
      expect(result.latestLedger).toBe(12345);
    });
  });
});
