import { storage } from "./storage";
import bcrypt from "bcryptjs";

export async function seedDemoAccounts() {
  try {
    console.log('seedDemoAccounts: starting');
    // Seed crypto pairs first
    const pairs = [
      { symbol: 'BTC/USDT', displayName: 'Bitcoin', baseSymbol: 'BTC', quoteSymbol: 'USDT', coinGeckoId: 'bitcoin' },
      { symbol: 'ETH/USDT', displayName: 'Ethereum', baseSymbol: 'ETH', quoteSymbol: 'USDT', coinGeckoId: 'ethereum' },
      { symbol: 'BNB/USDT', displayName: 'BNB', baseSymbol: 'BNB', quoteSymbol: 'USDT', coinGeckoId: 'binancecoin' },
      { symbol: 'SOL/USDT', displayName: 'Solana', baseSymbol: 'SOL', quoteSymbol: 'USDT', coinGeckoId: 'solana' },
      { symbol: 'XRP/USDT', displayName: 'Ripple', baseSymbol: 'XRP', quoteSymbol: 'USDT', coinGeckoId: 'ripple' },
      { symbol: 'ADA/USDT', displayName: 'Cardano', baseSymbol: 'ADA', quoteSymbol: 'USDT', coinGeckoId: 'cardano' },
      { symbol: 'LTC/USDT', displayName: 'Litecoin', baseSymbol: 'LTC', quoteSymbol: 'USDT', coinGeckoId: 'litecoin' },
      { symbol: 'DOGE/USDT', displayName: 'Dogecoin', baseSymbol: 'DOGE', quoteSymbol: 'USDT', coinGeckoId: 'dogecoin' },
      { symbol: 'MATIC/USDT', displayName: 'Polygon', baseSymbol: 'MATIC', quoteSymbol: 'USDT', coinGeckoId: 'matic-network' },
      { symbol: 'LINK/USDT', displayName: 'Chainlink', baseSymbol: 'LINK', quoteSymbol: 'USDT', coinGeckoId: 'chainlink' },
      { symbol: 'BCH/USDT', displayName: 'Bitcoin Cash', baseSymbol: 'BCH', quoteSymbol: 'USDT', coinGeckoId: 'bitcoin-cash' },
      { symbol: 'XLM/USDT', displayName: 'Stellar', baseSymbol: 'XLM', quoteSymbol: 'USDT', coinGeckoId: 'stellar' },
      { symbol: 'VET/USDT', displayName: 'Vechain', baseSymbol: 'VET', quoteSymbol: 'USDT', coinGeckoId: 'vechain' },
      { symbol: 'TRX/USDT', displayName: 'TRON', baseSymbol: 'TRX', quoteSymbol: 'USDT', coinGeckoId: 'tron' },
      { symbol: 'ATOM/USDT', displayName: 'Cosmos', baseSymbol: 'ATOM', quoteSymbol: 'USDT', coinGeckoId: 'cosmos' },
      { symbol: 'ALGO/USDT', displayName: 'Algorand', baseSymbol: 'ALGO', quoteSymbol: 'USDT', coinGeckoId: 'algorand' },
      { symbol: 'DOT/USDT', displayName: 'Polkadot', baseSymbol: 'DOT', quoteSymbol: 'USDT', coinGeckoId: 'polkadot' },
      { symbol: 'AVAX/USDT', displayName: 'Avalanche', baseSymbol: 'AVAX', quoteSymbol: 'USDT', coinGeckoId: 'avalanche-2' },
      { symbol: 'UNI/USDT', displayName: 'Uniswap', baseSymbol: 'UNI', quoteSymbol: 'USDT', coinGeckoId: 'uniswap' },
      { symbol: 'SHIB/USDT', displayName: 'Shiba Inu', baseSymbol: 'SHIB', quoteSymbol: 'USDT', coinGeckoId: 'shiba-inu' },
      { symbol: 'CRO/USDT', displayName: 'Cronos', baseSymbol: 'CRO', quoteSymbol: 'USDT', coinGeckoId: 'crypto-com-chain' },
      { symbol: 'OP/USDT', displayName: 'Optimism', baseSymbol: 'OP', quoteSymbol: 'USDT', coinGeckoId: 'optimism' },
      { symbol: 'ARB/USDT', displayName: 'Arbitrum', baseSymbol: 'ARB', quoteSymbol: 'USDT', coinGeckoId: 'arbitrum' },
      { symbol: 'NEAR/USDT', displayName: 'NEAR Protocol', baseSymbol: 'NEAR', quoteSymbol: 'USDT', coinGeckoId: 'near' },
      { symbol: 'ICP/USDT', displayName: 'Internet Computer', baseSymbol: 'ICP', quoteSymbol: 'USDT', coinGeckoId: 'internet-computer' },
    ];

    // Clear existing crypto pairs and reseed with all new pairs
    const existingPairs = await storage.getAllCryptoPairs();
    const existingSymbols = new Set(existingPairs.map(p => p.symbol));
    const newSymbols = new Set(pairs.map(p => p.symbol));
    
    // Delete pairs that are no longer in our list
    for (const existing of existingPairs) {
      if (!newSymbols.has(existing.symbol)) {
        // We would delete here if we had a delete method
      }
    }

    // Insert or skip existing pairs
    let createdPairs = 0;
    for (const pair of pairs) {
      const existing = await storage.getCryptoPair(pair.symbol);
      if (!existing) {
        await storage.createCryptoPair({
          ...pair,
          currentPrice: '0',
          minPrice: '0',
          maxPrice: '0',
          enabled: true,
        });
        createdPairs++;
        console.log(`seedDemoAccounts: created crypto pair ${pair.symbol}`);
      }
    }
    console.log(`seedDemoAccounts: created ${createdPairs} crypto pairs`);

    // Check if admin account exists
    const adminUser = await storage.getUserByUsername("admin");

    if (!adminUser) {
      console.log("seedDemoAccounts: Creating admin account...");
      const hashedPassword = await bcrypt.hash("admin", 10);
      const admin = await storage.createUser({
        username: "admin",
        email: "admin@cryptotrade.local",
        password: hashedPassword,
      });
      
      // Update balance and KYC after creation
      await storage.updateUserBalance(admin.id, "50000");
      await storage.updateUserKycStatus(admin.id, "verified");

      // Wallets are represented via user balances in this schema; explicit
      // wallet creation is not required. If you later add a `wallets` table,
      // implement `storage.createWallet` accordingly.
      console.log("seedDemoAccounts: Admin account created");
    } else {
      console.log('seedDemoAccounts: Admin account already exists');
    }

    // Initialize platform settings if not present
    const winRateSetting = await storage.getPlatformSetting("win_rate");
    if (!winRateSetting) {
      await storage.setPlatformSetting("win_rate", "42");
      console.log("seedDemoAccounts: initialized win_rate=42");
    }

    const payoutSetting = await storage.getPlatformSetting("payout_multiplier");
    if (!payoutSetting) {
      await storage.setPlatformSetting("payout_multiplier", "85");
      console.log("seedDemoAccounts: initialized payout_multiplier=85");
    }
    console.log('seedDemoAccounts: completed');
  } catch (error) {
    console.error("Error seeding demo accounts:", error);
  }
}

// If this file is executed directly (e.g. `tsx server/seed.ts`), run seeds.
async function runAllSeeds() {
  try {
    console.log('seed: running all seeders...');
    await seedDemoAccounts();
    await seedPaymentMethods();
    console.log('seed: all seeding completed');
    process.exit(0);
  } catch (err) {
    console.error('seed: error running seeds', err);
    process.exit(1);
  }
}

// Heuristic: if invoked directly via node/tsx the argv[1] will reference the executed file.
const invokedPath = process.argv && process.argv[1] ? process.argv[1] : '';
if (invokedPath.endsWith('/server/seed.ts') || invokedPath.endsWith('\\server\\seed.ts') || invokedPath.endsWith('seed.ts')) {
  void runAllSeeds();
}

export async function seedPaymentMethods() {
  try {
    console.log('seedPaymentMethods: starting');
    // Seed deposit methods
    const depositMethods = [
      {
        name: "bank_transfer",
        displayName: "Bank Transfer",
        description: "Wire transfer directly to our bank account",
        enabled: true,
        currency: "USDT",
        symbol: "$",
        exchangeRate: "1",
        minAmount: "50",
        maxAmount: "100000",
        processingTime: "1-2 business days",
        fee: "1.5",
        paymentAddressType: "Bank Account",
        paymentAddress: "Bank Account: 123456789\nRouting: 021000021\nBeneficiary: CryptoTrade Inc",
        icon: "bank",
      },
      {
        name: "crypto_wallet",
        displayName: "Crypto Wallet",
        description: "Send USDT to our cryptocurrency wallet",
        enabled: true,
        currency: "USDT",
        symbol: "$",
        exchangeRate: "1",
        minAmount: "1",
        maxAmount: "100000",
        processingTime: "5-15 minutes",
        fee: "0.5",
        paymentAddressType: "Wallet Address",
        paymentAddress: "0x1234567890123456789012345678901234567890",
        icon: "wallet",
        qrCode: "QR_CODE_HERE",
      },
      {
        name: "credit_card",
        displayName: "Credit/Debit Card",
        description: "Visa, Mastercard, or American Express",
        enabled: true,
        currency: "USDT",
        symbol: "$",
        exchangeRate: "1",
        minAmount: "10",
        maxAmount: "50000",
        processingTime: "Instant - 1 hour",
        fee: "3.5",
        paymentAddressType: "Card Processing",
        paymentAddress: "Card payments processed through Stripe",
        icon: "credit-card",
      },
    ];

    // Seed withdrawal methods
    const withdrawalMethods = [
      {
        name: "bank_transfer",
        displayName: "Bank Transfer",
        description: "Withdraw to your bank account",
        enabled: true,
        currency: "USDT",
        symbol: "$",
        exchangeRate: "1",
        minAmount: "50",
        maxAmount: "100000",
        processingTime: "1-2 business days",
        fee: "1.5",
        paymentAddressType: "Bank Account",
        paymentAddress: "Provide your bank details during withdrawal",
        icon: "bank",
      },
      {
        name: "crypto_wallet",
        displayName: "Crypto Wallet",
        description: "Withdraw to your cryptocurrency wallet",
        enabled: true,
        currency: "USDT",
        symbol: "$",
        exchangeRate: "1",
        minAmount: "10",
        maxAmount: "100000",
        processingTime: "5-15 minutes",
        fee: "0.5",
        paymentAddressType: "Wallet Address",
        paymentAddress: "Provide your wallet address",
        icon: "send",
      },
      {
        name: "paypal",
        displayName: "PayPal",
        description: "Withdraw directly to PayPal",
        enabled: true,
        currency: "USDT",
        symbol: "$",
        exchangeRate: "1",
        minAmount: "20",
        maxAmount: "50000",
        processingTime: "1-3 hours",
        fee: "2.5",
        paymentAddressType: "PayPal Email",
        paymentAddress: "Provide your PayPal email",
        icon: "send",
      },
    ];

    // Check and seed deposit methods
    let createdDeposit = 0;
    for (const method of depositMethods) {
      const existing = await storage.getDepositMethods().then(methods => 
        methods.find(m => m.name === method.name)
      );
      if (!existing) {
        await storage.createDepositMethod(method);
        createdDeposit++;
        console.log(`seedPaymentMethods: created deposit method ${method.name}`);
      }
    }
    console.log(`seedPaymentMethods: deposit methods created ${createdDeposit}`);

    // Check and seed withdrawal methods
    let createdWithdrawals = 0;
    for (const method of withdrawalMethods) {
      const existing = await storage.getWithdrawalMethods().then(methods => 
        methods.find(m => m.name === method.name)
      );
      if (!existing) {
        await storage.createWithdrawalMethod(method);
        createdWithdrawals++;
        console.log(`seedPaymentMethods: created withdrawal method ${method.name}`);
      }
    }
    console.log(`seedPaymentMethods: withdrawal methods created ${createdWithdrawals}`);
    console.log('seedPaymentMethods: completed');
  } catch (error) {
    console.error("Error seeding payment methods:", error);
  }
}
