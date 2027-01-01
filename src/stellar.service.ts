import { Injectable, Logger } from '@nestjs/common';
import type { rpc as SorobanRpc } from '@stellar/stellar-sdk';

export interface StellarSettlementResult {
  txHash: string | null;
  status: 'submitted' | 'skipped_unconfigured' | 'failed';
  contractId: string;
  error?: string;
}

/**
 * Orchestrates live Soroban smart contract invocations on Stellar Testnet/Mainnet.
 */
@Injectable()
export class StellarService {
  private readonly logger = new Logger(StellarService.name);
  private readonly rpcUrl =
    process.env.STELLAR_RPC_URL || 'https://soroban-testnet.stellar.org';
  private readonly networkPassphrase =
    process.env.STELLAR_NETWORK_PASSPHRASE ||
    'Test SDF Network ; September 2015';
  private readonly splitterContractId =
    process.env.STELLAR_SPLITTER_CONTRACT_ID ||
    'CC3YJ6BAEM2EOMCOYX3UVY3DNNQ26PDA7N5KXMWRTS7HD4CWNCGZH7JM';
  private readonly escrowContractId =
    process.env.STELLAR_ESCROW_CONTRACT_ID ||
    'CA2FBFRN6Y2WUFCYTN43URSLTOQEULCO65TFEUWD4HMJQCARDEUJYKDD';

  private async getRpcServer(): Promise<SorobanRpc.Server> {
    const { rpc } = await import('@stellar/stellar-sdk');
    return new rpc.Server(this.rpcUrl);
  }

  /**
   * Invokes the deployed Soroban RevenueSplitter contract's `distribute` method.
   */
  async distributeRevenue(
    amountUsdc: number,
  ): Promise<StellarSettlementResult> {
    const secret = process.env.STELLAR_SETTLEMENT_SECRET_KEY;
    if (!secret || !secret.startsWith('S') || secret.includes('MOCK')) {
      this.logger.warn(
        'STELLAR_SETTLEMENT_SECRET_KEY is not configured; skipping live Soroban submission.',
      );
      return {
        txHash: null,
        status: 'skipped_unconfigured',
        contractId: this.splitterContractId,
      };
    }

    try {
      const { Contract, Keypair, TransactionBuilder, nativeToScVal } =
        await import('@stellar/stellar-sdk');
      const server = await this.getRpcServer();
      const keypair = Keypair.fromSecret(secret);
      const sourceAccount = await server.getAccount(keypair.publicKey());
      const contract = new Contract(this.splitterContractId);

      // Convert USDC amount to 7-decimal stroops
      const stroops = BigInt(Math.round(amountUsdc * 10_000_000));
      const tx = new TransactionBuilder(sourceAccount, {
        fee: '100000',
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation(
          contract.call(
            'distribute',
            nativeToScVal(keypair.publicKey(), { type: 'address' }),
            nativeToScVal(stroops, { type: 'i128' }),
          ),
        )
        .setTimeout(30)
        .build();

      const prepared = await server.prepareTransaction(tx);
      prepared.sign(keypair);
      const response = await server.sendTransaction(prepared);

      this.logger.log(
        `Submitted Soroban distribute tx=${response.hash} status=${response.status}`,
      );

      return {
        txHash: response.hash,
        status: response.status === 'ERROR' ? 'failed' : 'submitted',
        contractId: this.splitterContractId,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Soroban distribute failed: ${message}`);
      return {
        txHash: null,
        status: 'failed',
        contractId: this.splitterContractId,
        error: message,
      };
    }
  }

  /**
   * Queries Soroban RPC health and returns configured contract metadata.
   */
  async getNetworkInfo() {
    const server = await this.getRpcServer();
    try {
      const latestLedger = await server.getLatestLedger();
      return {
        rpcUrl: this.rpcUrl,
        escrowContractId: this.escrowContractId,
        splitterContractId: this.splitterContractId,
        latestLedger: latestLedger.sequence,
      };
    } catch {
      return {
        rpcUrl: this.rpcUrl,
        escrowContractId: this.escrowContractId,
        splitterContractId: this.splitterContractId,
        latestLedger: null,
      };
    }
  }
}
