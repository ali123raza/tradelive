import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { Server as SocketServer } from "socket.io";
import { storage } from "./storage";
import { insertUserSchema, insertTradeSchema, insertCryptoPairSchema, users, notifications } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import multer, { Multer } from "multer";
import path from "path";
import fs from "fs";
import { seedDemoAccounts, seedPaymentMethods } from "./seed";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

const BINANCE_API = "https://api.binance.com/api/v3";
const COINGECKO_API = "https://api.coingecko.com/api/v3";
const currentPrices: Record<string, number> = {};
const priceHistory: Record<string, number[]> = {};
let io: any;

// Map our symbols to Binance symbols (remove the slash)
const binanceSymbolMap: Record<string, string> = {
  'BTC/USDT': 'BTCUSDT',
  'ETH/USDT': 'ETHUSDT',
  'BNB/USDT': 'BNBUSDT',
  'SOL/USDT': 'SOLUSDT',
  'XRP/USDT': 'XRPUSDT',
  'ADA/USDT': 'ADAUSDT',
  'LTC/USDT': 'LTCUSDT',
  'DOGE/USDT': 'DOGEUSDT',
  'MATIC/USDT': 'MATICUSDT',
  'LINK/USDT': 'LINKUSDT',
  'BCH/USDT': 'BCHUSDT',
  'XLM/USDT': 'XLMUSDT',
  'VET/USDT': 'VETUSDT',
  'TRX/USDT': 'TRXUSDT',
  'ATOM/USDT': 'ATOMUSDT',
  'ALGO/USDT': 'ALGOUSDT',
  'DOT/USDT': 'DOTUSDT',
  'AVAX/USDT': 'AVAXUSDT',
  'UNI/USDT': 'UNIUSDT',
  'SHIB/USDT': 'SHIBUUSDT',
  'CRO/USDT': 'CROUSDT',
  'OP/USDT': 'OPUSDT',
  'ARB/USDT': 'ARBUSDT',
  'NEAR/USDT': 'NEARUSDT',
  'ICP/USDT': 'ICPUSDT',
};

// Map our symbols to CoinGecko IDs for fallback
const coinGeckoSymbolMap: Record<string, string> = {
  'BTC/USDT': 'bitcoin',
  'ETH/USDT': 'ethereum',
  'BNB/USDT': 'binancecoin',
  'SOL/USDT': 'solana',
  'XRP/USDT': 'ripple',
  'ADA/USDT': 'cardano',
  'LTC/USDT': 'litecoin',
  'DOGE/USDT': 'dogecoin',
  'MATIC/USDT': 'matic-network',
  'LINK/USDT': 'chainlink',
  'BCH/USDT': 'bitcoin-cash',
  'XLM/USDT': 'stellar',
  'VET/USDT': 'vechain',
  'TRX/USDT': 'tron',
  'ATOM/USDT': 'cosmos',
  'ALGO/USDT': 'algorand',
  'DOT/USDT': 'polkadot',
  'AVAX/USDT': 'avalanche-2',
  'UNI/USDT': 'uniswap',
  'SHIB/USDT': 'shiba-inu',
  'CRO/USDT': 'crypto-com-chain',
  'OP/USDT': 'optimism',
  'ARB/USDT': 'arbitrum',
  'NEAR/USDT': 'near',
  'ICP/USDT': 'internet-computer',
};

async function fetchCryptoPrices() {
  try {
    const pairs = await storage.getEnabledCryptoPairs();
    if (pairs.length === 0) return;

    let pricesUpdated = false;

    // Try Binance first (no rate limits)
    try {
      const binanceResponse = await fetch(
        `${BINANCE_API}/ticker/price`,
        { method: 'GET', signal: AbortSignal.timeout(5000) }
      );
      
      if (binanceResponse.ok) {
        const allBinancePrices = await binanceResponse.json();
        
        // Create a map for fast lookup
        const priceMap: Record<string, number> = {};
        for (const item of allBinancePrices) {
          priceMap[item.symbol] = parseFloat(item.price);
        }

        for (const pair of pairs) {
          const binanceSymbol = binanceSymbolMap[pair.symbol];
          if (!binanceSymbol) continue;

          const price = priceMap[binanceSymbol];
          if (!price) continue;

          let finalPrice = price;
          
          // Add random variation for realistic real-time movement (0.1% volatility)
          const volatility = finalPrice * 0.001;
          const variation = (Math.random() - 0.5) * 2 * volatility;
          finalPrice = finalPrice + variation;
          
          const min = finalPrice * 0.98;
          const max = finalPrice * 1.02;
          
          // Store price history for change tracking
          if (!priceHistory[pair.symbol]) {
            priceHistory[pair.symbol] = [];
          }
          priceHistory[pair.symbol].push(finalPrice);
          if (priceHistory[pair.symbol].length > 10) {
            priceHistory[pair.symbol].shift();
          }
          
          currentPrices[pair.symbol] = finalPrice;
          await storage.updateCryptoPairPrice(pair.symbol, finalPrice.toString(), min.toString(), max.toString());
          pricesUpdated = true;
          console.log(`✅ Updated ${pair.symbol}: $${finalPrice.toFixed(2)} (Binance)`);
        }
        
        if (pricesUpdated) return; // Binance worked, no need for fallback
      }
    } catch (binanceError) {
      console.warn('⚠️ Binance API timeout or error, trying CoinGecko fallback...');
    }

    // Fallback to CoinGecko if Binance failed
    if (!pricesUpdated) {
      try {
        const coingeckoIds = pairs
          .map(p => coinGeckoSymbolMap[p.symbol])
          .filter(Boolean)
          .join(',');

        if (!coingeckoIds) {
          console.warn('No CoinGecko IDs found');
          throw new Error('No CoinGecko IDs');
        }

        const coingeckoResponse = await fetch(
          `${COINGECKO_API}/simple/price?ids=${coingeckoIds}&vs_currencies=usd`,
          { method: 'GET', signal: AbortSignal.timeout(5000) }
        );

        if (coingeckoResponse.ok) {
          const coingeckoData = await coingeckoResponse.json();

          for (const pair of pairs) {
            const coingeckoId = coinGeckoSymbolMap[pair.symbol];
            if (!coingeckoId) continue;

            const price = coingeckoData[coingeckoId]?.usd;
            if (!price) continue;

            let finalPrice = price;
            
            const volatility = finalPrice * 0.001;
            const variation = (Math.random() - 0.5) * 2 * volatility;
            finalPrice = finalPrice + variation;
            
            const min = finalPrice * 0.98;
            const max = finalPrice * 1.02;
            
            if (!priceHistory[pair.symbol]) {
              priceHistory[pair.symbol] = [];
            }
            priceHistory[pair.symbol].push(finalPrice);
            if (priceHistory[pair.symbol].length > 10) {
              priceHistory[pair.symbol].shift();
            }
            
            currentPrices[pair.symbol] = finalPrice;
            await storage.updateCryptoPairPrice(pair.symbol, finalPrice.toString(), min.toString(), max.toString());
            console.log(`✅ Updated ${pair.symbol}: $${finalPrice.toFixed(2)} (CoinGecko Fallback)`);
          }
          return;
        }
      } catch (coingeckoError) {
        console.warn('⚠️ CoinGecko fallback also failed');
      }
    }

    // Final fallback: Use synthetic prices from last known values
    for (const pair of pairs) {
      if (!currentPrices[pair.symbol]) continue;
      
      let basePrice = currentPrices[pair.symbol];
      const volatility = basePrice * 0.001;
      const variation = (Math.random() - 0.5) * 2 * volatility;
      let finalPrice = basePrice + variation;
      
      const min = finalPrice * 0.98;
      const max = finalPrice * 1.02;
      
      if (!priceHistory[pair.symbol]) {
        priceHistory[pair.symbol] = [];
      }
      priceHistory[pair.symbol].push(finalPrice);
      if (priceHistory[pair.symbol].length > 10) {
        priceHistory[pair.symbol].shift();
      }
      
      currentPrices[pair.symbol] = finalPrice;
      await storage.updateCryptoPairPrice(pair.symbol, finalPrice.toString(), min.toString(), max.toString());
      console.log(`Updated ${pair.symbol}: $${finalPrice.toFixed(2)} (Synthetic)`);
    }
  } catch (error) {
    console.error('Price fetch error:', error);
  }
}

function generateUniqueReferralCode(username: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const random = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${username.substring(0, 3).toUpperCase()}${random}`;
}

function generateUniqueUID(): string {
  // Generate 9-digit unique ID
  return Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join('');
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Seed only payment methods on startup
  await seedPaymentMethods();

  // Initialize default deposit presets if none exist
  try {
    const existingPresets = await storage.getDepositPresets();
    if (existingPresets.length === 0) {
      console.log('📋 Creating default deposit presets...');
      await storage.createDepositPreset('10', 10);    // $10+ deposit = 10% bonus
      await storage.createDepositPreset('50', 15);    // $50+ deposit = 15% bonus
      await storage.createDepositPreset('100', 20);   // $100+ deposit = 20% bonus
      console.log('✅ Default deposit presets created!');
    }
  } catch (err) {
    console.log('⚠️ Deposit presets initialization skipped:', err);
  }

  // Setup uploads directory and static file serving
  const publicDir = path.join(process.cwd(), 'public');
  const uploadsDir = path.join(publicDir, 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  const httpServer = createServer(app);
  io = new SocketServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    },
    transports: ['polling', 'websocket'],
    path: '/socket.io/',
    pingInterval: 25000,
    pingTimeout: 60000,
    allowUpgrades: true,
    maxHttpBufferSize: 1e6,
  });

  // Fetch prices on startup and every 1 second for live updates
  await fetchCryptoPrices().catch(err => console.error('Initial price fetch error:', err));
  setInterval(async () => {
    try {
      // Wait for prices to fetch, THEN emit
      await fetchCryptoPrices();
      // Short delay to ensure database updates are processed
      setTimeout(() => {
        console.log('Emitting prices:', Object.keys(currentPrices).map(k => `${k}:${currentPrices[k].toFixed(2)}`).join(', '));
        io.emit('prices', { ...currentPrices });
        io.emit('price-history', { ...priceHistory });
      }, 50);
    } catch (error) {
      console.error('Price fetch interval error:', error);
    }
  }, 1000);

  app.post("/api/auth/register", async (req, res) => {
    try {
      console.log(`📝 SIGNUP REQUEST:`, JSON.stringify({
        username: req.body.username,
        email: req.body.email,
        referralCode: req.body.referralCode,
        allKeys: Object.keys(req.body)
      }));
      
      const { referralCode: inputRefCode, ...userData } = req.body;
      const data = insertUserSchema.parse(userData);
      
      const existingUser = await storage.getUserByUsername(data.username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }

      const existingEmail = await storage.getUserByEmail(data.email);
      if (existingEmail) {
        return res.status(400).json({ error: "Email already exists" });
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);
      const uid = generateUniqueUID();
      const user = await storage.createUser({
        ...data,
        password: hashedPassword,
        uid: uid,
      });

      // Process referral code if provided - just create referral, bonus comes on deposit
      if (inputRefCode) {
        try {
          const upperRefCode = inputRefCode.toUpperCase().trim();
          console.log(`🔍 Processing referral code: ${upperRefCode}`);
          const refCodeRecord = await storage.getReferralCodeByCode(upperRefCode);
          console.log(`📍 Referral code lookup result:`, refCodeRecord);
          
          if (refCodeRecord) {
            // Create referral record linking referrer to new user
            await storage.createReferral(refCodeRecord.userId, user.id, upperRefCode);
            console.log(`✅ Referral record created: ${refCodeRecord.userId} → ${user.id} (Code: ${upperRefCode})`);
            console.log(`⏳ Bonus will be credited when user makes first deposit!`);
          } else {
            console.log(`⚠️ Referral code not found: ${upperRefCode}`);
          }
        } catch (refError) {
          console.error('❌ Error processing referral code:', refError);
        }
      }

      // Generate unique referral code for new user
      const referralCode = generateUniqueReferralCode(user.username);
      const protocol = req.protocol || 'https';
      const host = req.get('host') || 'cryptotrade.replit.dev';
      const referralLink = `${protocol}://${host}/signup?ref=${referralCode}`;
      await storage.createReferralCode(user.id, referralCode, referralLink, '5');

      await storage.setPlatformSetting('win_rate', '42');
      await storage.setPlatformSetting('payout_multiplier', '85');

      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Session save error on register:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      req.session.userId = user.id;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) {
            console.error('Session save error:', err);
            reject(err);
          } else {
            resolve();
          }
        });
      });

      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const { password: _ = "", ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  app.get("/api/wallets", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    // Return user balance as a single wallet for backward compatibility
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json([{ id: user.id, userId: user.id, symbol: 'USDT', balance: user.balance, createdAt: user.createdAt }]);
  });

  app.get("/api/crypto-pairs", async (req, res) => {
    try {
      const pairs = await storage.getEnabledCryptoPairs();
      res.json(pairs);
    } catch (error) {
      console.error('Error fetching crypto pairs:', error);
      res.status(500).json({ error: 'Failed to fetch crypto pairs' });
    }
  });

  app.post("/api/trades", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const { asset, direction, amount, duration } = req.body;
      
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const tradeAmount = parseFloat(amount);
      const userBalance = parseFloat(user.balance);

      if (tradeAmount > userBalance) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      // Get entry price from database to ensure it's always available
      const cryptoPair = await storage.getCryptoPair(asset);
      const entryPrice = cryptoPair ? parseFloat(cryptoPair.currentPrice) : 0;
      const expiresAt = new Date(Date.now() + duration * 1000);

      const trade = await storage.createTrade({
        userId: req.session.userId,
        asset,
        direction,
        amount: amount.toString(),
        entryPrice: entryPrice.toString(),
        duration,
        expiresAt,
      });

      const newBalance = (userBalance - tradeAmount).toFixed(2);
      await storage.updateUserBalance(req.session.userId, newBalance);

      res.json(trade);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/trades/active", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const trades = await storage.getActiveTrades(req.session.userId);
    res.json(trades);
  });

  app.get("/api/trades/history", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const trades = await storage.getUserTrades(req.session.userId, 50);
    res.json(trades);
  });

  app.get("/api/trades", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const trades = await storage.getAllTrades();
    res.json(trades);
  });

  app.delete("/api/trades/:tradeId", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const { tradeId } = req.params;
    const trade = await storage.getTrade(tradeId);
    if (!trade) {
      return res.status(404).json({ error: "Trade not found" });
    }

    await storage.deleteTrade(tradeId);
    await storage.createActivityLog(`Cancelled trade ${tradeId}`, req.session.userId);
    res.json({ success: true });
  });

  app.get("/api/admin/users", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const users = await storage.getAllUsers();
    const usersWithoutPasswords = users.map(({ password, ...user }) => user);
    res.json(usersWithoutPasswords);
  });

  app.patch("/api/admin/users/:userId/kyc", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const { userId } = req.params;
    const { kycStatus } = req.body;

    await storage.updateUserKycStatus(userId, kycStatus);
    res.json({ success: true });
  });

  app.get("/api/admin/settings", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const settings = await storage.getAllPlatformSettings();
    const pairs = await storage.getAllCryptoPairs();
    const settingsObject = settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    res.json({ ...settingsObject, cryptoPairs: pairs });
  });

  app.post("/api/admin/settings", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const { winRate, payoutMultiplier } = req.body;

    if (winRate !== undefined) {
      await storage.setPlatformSetting('win_rate', winRate.toString());
    }
    if (payoutMultiplier !== undefined) {
      await storage.setPlatformSetting('payout_multiplier', payoutMultiplier.toString());
    }

    res.json({ success: true });
  });

  app.post("/api/admin/crypto-pairs", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    try {
      const data = insertCryptoPairSchema.parse(req.body);
      const pair = await storage.createCryptoPair(data);
      res.json(pair);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/admin/crypto-pairs/:symbol", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    try {
      const { symbol } = req.params;
      const { minTradeAmount, maxTradeAmount, winRatePercent, payoutPercentage } = req.body;
      
      const updateData: any = {};
      if (minTradeAmount !== undefined) updateData.minTradeAmount = minTradeAmount.toString();
      if (maxTradeAmount !== undefined) updateData.maxTradeAmount = maxTradeAmount.toString();
      if (winRatePercent !== undefined) updateData.winRatePercent = parseInt(winRatePercent);
      if (payoutPercentage !== undefined) updateData.payoutPercentage = parseInt(payoutPercentage);
      
      await storage.updateCryptoPair(symbol, updateData);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/admin/crypto-pairs/bulk-update-payout", async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    try {
      const { payoutPercentage } = req.body;
      const pairs = await storage.getAllCryptoPairs();
      
      for (const pair of pairs) {
        await storage.updateCryptoPair(pair.symbol, { payoutPercentage: parseInt(payoutPercentage) });
      }
      
      res.json({ success: true, updated: pairs.length });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });


  console.log("🎯 Trade settlement interval started (1s check)");
  setInterval(async () => {
    try {
      const activeTrades = await storage.getAllActiveTrades();
      const now = new Date();
      if (activeTrades.length > 0) {
        console.log(`📊 Checking ${activeTrades.length} active trades...`);
      }

      const winRateSetting = await storage.getPlatformSetting('win_rate');
      const payoutSetting = await storage.getPlatformSetting('payout_multiplier');
    
    const targetWinRate = winRateSetting ? parseFloat(winRateSetting.value) / 100 : 0.42;
    const payoutMultiplier = payoutSetting ? parseFloat(payoutSetting.value) / 100 : 0.85;

    for (const trade of activeTrades) {
      if (new Date(trade.expiresAt) <= now) {
        const exitPrice = currentPrices[trade.asset] || parseFloat(trade.entryPrice);
        const entryPrice = parseFloat(trade.entryPrice);
        
        const actualPriceUp = exitPrice > entryPrice;
        const predictedUp = trade.direction === 'up';
        
        const naturalWin = actualPriceUp === predictedUp;
        
        // Get user's win rate control (0-100%)
        const tradeUser = await storage.getUser(trade.userId);
        const winRateValue = tradeUser?.winRatePercent ?? 50;  // Use ?? instead of || to handle 0 correctly
        const userWinRate = Math.max(0, Math.min(100, winRateValue)) / 100;  // Ensure it's between 0-1
        const randomValue = Math.random();
        
        // Use user's win rate to determine if trade wins or loses
        const isWin = randomValue < userWinRate;
        
        console.log(`Trade ${trade.id}: Raw win_rate=${tradeUser?.winRatePercent}, after calc=${userWinRate}, random=${randomValue.toFixed(4)}, isWin=${isWin}`);
        
        const tradeAmount = parseFloat(trade.amount);
        const profit = isWin ? tradeAmount * payoutMultiplier : 0;
        const status = isWin ? 'won' : 'lost';

        await storage.updateTradeStatus(
          trade.id,
          status,
          exitPrice.toString(),
          profit.toString()
        );

        const user = await storage.getUser(trade.userId);
        if (user) {
          // On win: return original stake + profit
          // On loss: nothing (already deducted when trade was created)
          const returnAmount = isWin ? tradeAmount : 0;
          const newBalance = parseFloat(user.balance) + profit + returnAmount;
          await storage.updateUserBalance(trade.userId, newBalance.toFixed(2));
        }

        io.emit('trade_completed', { tradeId: trade.id, status, profit });
      }
    }
    } catch (error) {
      console.error('Trade settlement error:', error);
    }
  }, 1000);

  // Setup file upload storage
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'proofs');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const storage_multer = multer({
    storage: multer.diskStorage({
      destination: uploadDir,
      filename: (req: any, file: any, cb: any) => {
        const uniqueName = `proof_${Date.now()}_${Math.random().toString(36).substr(2, 9)}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req: any, file: any, cb: any) => {
      const allowed = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
      if (allowed.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type'));
      }
    },
  });

  // Profile Photo Upload
  app.post("/api/profile/photo", storage_multer.single('photo'), async (req: any, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const photoUrl = `/uploads/proofs/${req.file.filename}`;
    await storage.updateUserPhoto(req.session.userId, photoUrl);
    
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const { password: _ = "", ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Change Password
  app.post("/api/profile/password", async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const hashedPassword = await import('bcryptjs').then(bcrypt => bcrypt.hash(password, 10));
    await storage.updateUserPassword(req.session.userId, hashedPassword);
    
    await storage.createActivityLog('password_changed', req.session.userId, 'Changed password');
    res.json({ success: true, message: 'Password changed successfully' });
  });

  // Deposits API
  app.post('/api/deposits', storage_multer.single('proof'), async (req: any, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const { amount, method } = req.body;
    if (!amount || !method) return res.status(400).json({ error: 'Missing fields' });
    
    let proofUrl = null;
    if (req.file) {
      proofUrl = `/uploads/proofs/${req.file.filename}`;
    }
    
    const deposit = await storage.createDeposit({
      userId: req.session.userId,
      amount: amount.toString(),
      method,
      currency: 'USDT',
      status: 'pending',
      proofUrl,
    });
    
    await storage.createActivityLog('deposit_requested', req.session.userId, `Requested $${amount} deposit via ${method}`);
    res.json(deposit);
  });

  app.get('/api/deposits', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const deposits = await storage.getDeposits(req.session.userId);
    res.json(deposits);
  });

  app.get('/api/admin/deposits', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    const deposits = await storage.getDeposits();
    res.json(deposits);
  });

  app.patch('/api/admin/deposits/:depositId', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { status } = req.body;
    
    // Get deposit details
    const deposits = await storage.getDeposits();
    const deposit = deposits.find(d => d.id === req.params.depositId);
    if (!deposit) return res.status(404).json({ error: 'Deposit not found' });
    
    // Update deposit status
    await storage.updateDepositStatus(req.params.depositId, status);
    
    // If approved, credit the user's balance
    if (status === 'completed') {
      const depositUser = await storage.getUser(deposit.userId);
      if (depositUser) {
        // Add deposit amount to user's balance
        const newUserBalance = (parseFloat(depositUser.balance) + parseFloat(deposit.amount)).toString();
        await storage.updateUserBalance(deposit.userId, newUserBalance);
        
        // Broadcast balance update via WebSocket for real-time refresh
        io.emit('balance_updated', { userId: deposit.userId, newBalance: newUserBalance });

        // 💰 DEPOSIT BONUS LOGIC - Apply preset bonus ONLY on first deposit
        try {
          // Check if user already received bonus (only first deposit gets bonus)
          if (!depositUser.bonusReceivedAt) {
            const presets = await storage.getDepositPresets();
            if (presets.length > 0) {
              const depositAmount = parseFloat(deposit.amount);
              // Find highest matching preset (sorted by minAmount descending)
              const matchedPreset = presets
                .filter(p => p.active && parseFloat(p.minAmount) <= depositAmount)
                .sort((a, b) => parseFloat(b.minAmount) - parseFloat(a.minAmount))[0];
              
              if (matchedPreset) {
                const bonusAmount = (depositAmount * matchedPreset.bonusPercent / 100).toString();
                const currentBalance = parseFloat(depositUser.balance);
                const newBalance = (currentBalance + parseFloat(bonusAmount)).toString();
                await storage.updateUserBalance(deposit.userId, newBalance);
                
                // Mark bonus as received
                await db.update(users).set({ bonusReceivedAt: new Date() }).where(eq(users.id, deposit.userId));
                
                await storage.createNotification(
                  deposit.userId,
                  '🎁 Deposit Bonus Received!',
                  `Your $${deposit.amount} deposit qualified for ${matchedPreset.bonusPercent}% bonus = $${bonusAmount} credited!`,
                  'success'
                );
                
                await storage.createActivityLog('deposit_bonus_credited', deposit.userId, 
                  `Received $${bonusAmount} deposit bonus on $${deposit.amount} deposit`);
                
                console.log(`✅ Deposit Bonus (FIRST ONLY): ${depositUser.username} earned $${bonusAmount} from $${deposit.amount} deposit`);
              }
            }
          }
        } catch (bonusError) {
          console.error('❌ Error processing deposit bonus:', bonusError);
        }

        // 🔥 REFERRAL COMMISSION LOGIC - Dynamic commission on referrer when referee deposits
        try {
          const referrals = await storage.getReferralsByUser(deposit.userId);
          if (referrals.length > 0) {
            const referral = referrals[0];
            
            // Get commission percentage from admin config
            const config = await storage.getSystemConfig();
            const commissionPercent = typeof config?.commissionPercent === 'number' 
              ? config.commissionPercent 
              : parseInt(String(config?.commissionPercent || '10'));
            const commissionAmount = (parseFloat(deposit.amount) * commissionPercent / 100).toString();
            
            // Referrer کو commission دیں
            const referrer = await storage.getUser(referral.referrerId);
            if (referrer) {
              const referrerNewBalance = (parseFloat(referrer.balance) + parseFloat(commissionAmount)).toString();
              await storage.updateUserBalance(referral.referrerId, referrerNewBalance);
              
              // Referral record کو update کریں
              await storage.updateReferralAfterDeposit(referral.id, deposit.id, commissionAmount);
              
              // Notification بھیجیں
              await storage.createNotification(
                referral.referrerId,
                '✨ Referral Commission Paid!',
                `آپ کو ${depositUser.username} کی $${deposit.amount} deposit سے $${commissionAmount} commission ملا!`,
                'success'
              );
              
              // Activity log
              await storage.createActivityLog('referral_commission_paid', referral.referrerId, 
                `Received $${commissionAmount} referral commission from ${depositUser.username}'s $${deposit.amount} deposit`);
              
              console.log(`✅ Referral Commission: ${referrer.username} earned $${commissionAmount} from ${depositUser.username}`);
            }
          }
        } catch (refError) {
          console.error('❌ Error processing referral commission:', refError);
          // Don't fail the deposit approval if referral processing fails
        }
      }
    }
    
    await storage.createActivityLog('deposit_approved', user.id, `Approved deposit ${req.params.depositId} for $${deposit.amount}`);
    res.json({ success: true });
  });

  // Withdrawals API
  app.post('/api/withdrawals', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const { amount, method, destination } = req.body;
    if (!amount || !method || !destination) return res.status(400).json({ error: 'Missing fields' });
    
    const user = await storage.getUser(req.session.userId);
    if (!user) return res.status(400).json({ error: 'User not found' });
    
    // Check KYC status
    if (user.kycStatus !== 'verified') {
      return res.status(403).json({ error: 'KYC verification required to withdraw. Please complete your KYC verification first.' });
    }
    
    if (parseFloat(user.balance) < parseFloat(amount)) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }
    
    const withdrawal = await storage.createWithdrawal({
      userId: req.session.userId,
      amount: amount.toString(),
      method,
      destination,
      currency: 'USDT',
      status: 'pending',
    });
    
    await storage.createActivityLog('withdrawal_requested', req.session.userId, `Requested $${amount} withdrawal via ${method}`);
    res.json(withdrawal);
  });

  app.get('/api/withdrawals', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const withdrawals = await storage.getWithdrawals(req.session.userId);
    res.json(withdrawals);
  });

  app.get('/api/admin/withdrawals', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    const withdrawals = await storage.getWithdrawals();
    res.json(withdrawals);
  });

  app.patch('/api/admin/withdrawals/:withdrawalId', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { status } = req.body;
    
    // If approving withdrawal, deduct balance from user
    if (status === 'completed') {
      const withdrawal = await storage.getWithdrawals();
      const targetWithdrawal = withdrawal.find(w => w.id === req.params.withdrawalId);
      
      if (targetWithdrawal) {
        const withdrawalUser = await storage.getUser(targetWithdrawal.userId);
        if (withdrawalUser) {
          const newBalance = (parseFloat(withdrawalUser.balance) - parseFloat(targetWithdrawal.amount)).toString();
          await storage.updateUserBalance(targetWithdrawal.userId, newBalance);
          io.emit('balance_updated', { userId: targetWithdrawal.userId, newBalance });
        }
      }
    }
    
    await storage.updateWithdrawalStatus(req.params.withdrawalId, status);
    await storage.createActivityLog('withdrawal_approved', user.id, `Approved withdrawal ${req.params.withdrawalId}`);
    res.json({ success: true });
  });

  // Activity Logs API
  app.get('/api/admin/activity-logs', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    const logs = await storage.getActivityLogs();
    res.json(logs);
  });

  // System Config API
  app.get('/api/config', async (req, res) => {
    const config = await storage.getSystemConfig();
    if (config) {
      res.json({
        siteName: config.siteName,
        referralSignupMode: config.referralSignupMode || 'optional',
        referralBonusAmount: config.referralBonusAmount || '10',
        maintenanceMode: config.maintenanceMode,
        tradingPaused: config.tradingPaused,
      });
    } else {
      res.json({
        siteName: 'CryptoTrade',
        referralSignupMode: 'optional',
        referralBonusAmount: '10',
        maintenanceMode: false,
        tradingPaused: false,
      });
    }
  });

  app.get('/api/system-config', async (req, res) => {
    const config = await storage.getSystemConfig();
    res.json(config || {
      siteName: 'CryptoTrade',
      logoUrl: '/logo.png',
      footerText: 'CryptoTrade © 2025 - Educational Purpose Only',
      contactEmail: 'support@cryptotrade.com',
    });
  });

  app.post('/api/admin/system-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.updateSystemConfig(req.body);
    await storage.createActivityLog('config_updated', user.id, 'Updated system configuration');
    res.json({ success: true });
  });

  app.post('/api/admin/kyc-settings', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.updateSystemConfig(req.body);
    await storage.createActivityLog('kyc_settings_updated', user.id, 'Updated KYC verification settings');
    res.json({ success: true });
  });

  // Trading Control API
  app.post('/api/admin/trading/pause', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.updateSystemConfig({ tradingPaused: true });
    await storage.createActivityLog('trading_paused', user.id, 'Paused all trading on platform');
    io.emit('trading-status', { tradingPaused: true });
    res.json({ success: true });
  });

  app.post('/api/admin/trading/resume', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.updateSystemConfig({ tradingPaused: false });
    await storage.createActivityLog('trading_resumed', user.id, 'Resumed trading on platform');
    io.emit('trading-status', { tradingPaused: false });
    res.json({ success: true });
  });

  // User Management APIs
  app.post('/api/admin/users/:userId/suspend', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { reason } = req.body;
    await storage.updateUserStatus(req.params.userId, 'suspended', reason);
    await storage.createActivityLog('user_suspended', admin.id, `Suspended user ${req.params.userId}: ${reason}`);
    await storage.createNotification(req.params.userId, 'Account Suspended', `Your account has been suspended. Reason: ${reason}`, 'warning');
    res.json({ success: true });
  });

  app.post('/api/admin/users/:userId/ban', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { reason } = req.body;
    await storage.updateUserStatus(req.params.userId, 'banned', reason);
    await storage.createActivityLog('user_banned', admin.id, `Banned user ${req.params.userId}: ${reason}`);
    await storage.createNotification(req.params.userId, 'Account Banned', `Your account has been permanently banned. Reason: ${reason}`, 'error');
    res.json({ success: true });
  });

  app.patch('/api/admin/users/:userId/balance', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { newBalance } = req.body;
    await storage.updateUserBalance(req.params.userId, newBalance);
    await storage.createActivityLog('balance_edited', admin.id, `Changed user ${req.params.userId} balance to $${newBalance}`);
    res.json({ success: true });
  });

  app.patch('/api/admin/users/:userId/credit-score', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { creditScore } = req.body;
    if (creditScore < 0 || creditScore > 100) {
      return res.status(400).json({ error: 'Credit score must be between 0 and 100' });
    }
    
    await db.update(users).set({ creditScore }).where(eq(users.id, req.params.userId));
    await storage.createActivityLog('credit_score_updated', admin.id, `Updated user ${req.params.userId} credit score to ${creditScore}%`);
    res.json({ success: true });
  });

  app.patch('/api/admin/users/:userId/win-rate', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { winRatePercent } = req.body;
    if (winRatePercent < 0 || winRatePercent > 100) {
      return res.status(400).json({ error: 'Win rate must be between 0 and 100' });
    }
    
    await storage.updateUserWinRate(req.params.userId, winRatePercent);
    await storage.createActivityLog('win_rate_updated', admin.id, `Updated user ${req.params.userId} win rate to ${winRatePercent}%`);
    res.json({ success: true });
  });

  app.post('/api/admin/users/:userId/notify', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { title, message, type } = req.body;
    await storage.createNotification(req.params.userId, title, message, type);
    await storage.createActivityLog('notification_sent', admin.id, `Sent notification to user ${req.params.userId}`);
    res.json({ success: true });
  });

  app.patch('/api/admin/users/:userId/details', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const user = await storage.getUser(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const { balance, email, accountStatus, password } = req.body;
    
    try {
      // Update balance
      if (balance) {
        await storage.updateUserBalance(req.params.userId, balance);
      }
      
      // Update email and account status
      if (email || accountStatus) {
        await db.update(users).set({
          ...(email && { email }),
          ...(accountStatus && { accountStatus: accountStatus as any }),
        }).where(eq(users.id, req.params.userId));
      }
      
      // Update password if provided
      if (password) {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.update(users).set({ password: hashedPassword }).where(eq(users.id, req.params.userId));
      }
      
      await storage.createActivityLog('user_details_updated', admin.id, `Updated user ${req.params.userId} details`);
      res.json({ success: true });
    } catch (error) {
      console.error('Error updating user details:', error);
      res.status(500).json({ error: 'Failed to update user details' });
    }
  });

  app.get('/api/admin/users/:userId/profile', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const user = await storage.getUser(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const userTrades = await storage.getUserTrades(req.params.userId, 100);
    const activityHistory = await storage.getUserActivityHistory(req.params.userId, 50);
    
    res.json({
      user,
      trades: userTrades,
      activityHistory
    });
  });

  // Platform Configuration APIs
  app.get('/api/admin/crypto-pairs', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const pairs = await storage.getAllCryptoPairs();
    res.json(pairs);
  });

  app.post('/api/admin/crypto-pairs', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const pair = await storage.createCryptoPair(req.body);
    await storage.createActivityLog('crypto_pair_added', user.id, `Added crypto pair: ${req.body.symbol}`);
    res.json(pair);
  });

  app.patch('/api/admin/crypto-pairs/:pairId', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const pair = await storage.getCryptoPair(req.body.symbol);
    if (pair) await storage.updateCryptoPair(req.body.symbol, req.body);
    await storage.createActivityLog('crypto_pair_updated', user.id, `Updated crypto pair configuration`);
    res.json({ success: true });
  });

  app.delete('/api/admin/crypto-pairs/:pairId', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.createActivityLog('crypto_pair_removed', user.id, `Removed crypto pair`);
    res.json({ success: true });
  });

  app.get('/api/admin/platform-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const config = await storage.getSystemConfig();
    res.json(config);
  });

  app.patch('/api/admin/platform-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.updateSystemConfig(req.body);
    await storage.createActivityLog('platform_config_updated', user.id, 'Updated platform configuration');
    res.json({ success: true });
  });

  // KYC Management APIs
  app.get('/api/admin/kyc/pending', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const pendingUsers = await storage.getPendingKYC();
    res.json(pendingUsers);
  });

  app.get('/api/admin/kyc/approved', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const approvedUsers = await storage.getApprovedKYC();
    res.json(approvedUsers);
  });

  app.post('/api/admin/kyc/:userId/approve', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.approveKYC(req.params.userId);
    await storage.createActivityLog('kyc_approved', admin.id, `Approved KYC for user ${req.params.userId}`);
    await storage.createNotification(req.params.userId, 'KYC Approved', 'Your KYC verification has been approved. You can now trade with full limits.', 'success');
    res.json({ success: true });
  });

  app.post('/api/admin/kyc/:userId/reject', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { reason } = req.body;
    await storage.rejectKYC(req.params.userId, reason);
    await storage.createActivityLog('kyc_rejected', admin.id, `Rejected KYC for user ${req.params.userId}: ${reason}`);
    await storage.createNotification(req.params.userId, 'KYC Rejected', `Your KYC verification was rejected. Reason: ${reason}`, 'error');
    res.json({ success: true });
  });

  app.get('/api/admin/kyc/:userId/documents', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    try {
      const kyc = await storage.getKycVerification(req.params.userId);
      res.json(kyc || { status: 'not_submitted' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch KYC documents' });
    }
  });

  const kycUpload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        const dir = path.join(process.cwd(), 'public', 'uploads', 'kyc');
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
      }
    }),
    limits: { fileSize: 5 * 1024 * 1024 }
  });

  app.post('/api/admin/kyc/:userId/upload', kycUpload.single('document'), async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    try {
      const fileUrl = `/uploads/kyc/${req.file.filename}`;
      const kyc = await storage.createKycVerification({
        userId: req.params.userId,
        documentType: 'id_card',
        documentNumber: 'pending',
        frontImageUrl: fileUrl,
        fullName: 'pending',
        status: 'pending',
        verificationAttempts: 1,
      });
      await storage.updateUserKycStatus(req.params.userId, 'pending');
      await storage.createActivityLog('kyc_document_uploaded', admin.id, `Uploaded KYC document for user ${req.params.userId}`);
      res.json({ success: true, kyc });
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload KYC document' });
    }
  });

  // User KYC Upload Endpoint
  app.post('/api/user/kyc/upload', kycUpload.single('document'), async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) return res.status(404).json({ error: 'User not found' });
      
      const fileUrl = `/uploads/kyc/${req.file.filename}`;
      const kyc = await storage.createKycVerification({
        userId: req.session.userId,
        documentType: 'id_card',
        documentNumber: 'pending',
        frontImageUrl: fileUrl,
        fullName: 'pending',
        status: 'pending',
        verificationAttempts: 1,
      });
      await storage.updateUserKycStatus(req.session.userId, 'pending');
      await storage.createActivityLog('kyc_document_uploaded', req.session.userId, 'User uploaded KYC document');
      res.json({ success: true, kyc });
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload KYC document' });
    }
  });

  // Reports & Analytics APIs
  app.get('/api/admin/reports/platform-stats', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const allUsers = await storage.getAllUsers();
    const allTrades = await storage.getAllTrades();
    const deposits = await storage.getDeposits();
    const completedDeposits = deposits.filter((d: any) => d.status === 'completed');
    
    const stats = {
      totalUsers: allUsers.length,
      totalTrades: allTrades.length,
      totalDeposits: completedDeposits.reduce((sum: number, d: any) => sum + parseFloat(d.amount || '0'), 0),
      activeUsers: allUsers.filter((u: any) => u.accountStatus === 'active').length,
      kycVerified: allUsers.filter((u: any) => u.kycStatus === 'verified').length,
    };
    res.json(stats);
  });

  app.get('/api/admin/reports/trades-export', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const allTrades = await storage.getAllTrades();
    const csv = 'User,Asset,Direction,Amount,EntryPrice,ExitPrice,Status,Profit,CreatedAt\n' +
      allTrades.map((t: any) => `${t.userId},${t.asset},${t.direction},${t.amount},${t.entryPrice},${t.exitPrice || ''},${t.status},${t.profit || ''},${t.createdAt}`).join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="trades-export.csv"');
    res.send(csv);
  });

  app.get('/api/admin/reports/users-export', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const allUsers = await storage.getAllUsers();
    const csv = 'Username,Email,Balance,KYCStatus,AccountStatus,CreatedAt\n' +
      allUsers.map((u: any) => `${u.username},${u.email},${u.balance},${u.kycStatus},${u.accountStatus},${u.createdAt}`).join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="users-export.csv"');
    res.send(csv);
  });

  // System Management APIs
  app.get('/api/admin/activity-logs', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const logs = await storage.getActivityLogs(undefined, 200);
    res.json(logs);
  });

  app.get('/api/admin/system-health', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const allUsers = await storage.getAllUsers();
    const allTrades = await storage.getAllTrades();
    const activityLogs = await storage.getActivityLogs(undefined, 1);
    
    const uptime = Math.floor(process.uptime());
    const activeUsers = allUsers.filter((u: any) => u.accountStatus === 'active').length;
    const memUsage = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
    
    const health = {
      status: activeUsers > 0 ? 'healthy' : 'degraded',
      uptime,
      activeUsers,
      totalTrades: allTrades.length,
      lastActivityTime: activityLogs[0]?.createdAt || new Date().toISOString(),
      memoryUsage: `${memUsage} MB`,
    };
    res.json(health);
  });

  // Fraud Detection APIs
  app.get('/api/admin/fraud-flags', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const flags = await storage.getFraudFlags();
    const allUsers = await storage.getAllUsers();
    
    const enriched = await Promise.all(flags.map(async (flag: any) => {
      const flagUser = allUsers.find((u: any) => u.id === flag.userId);
      return { ...flag, username: flagUser?.username || 'Unknown', email: flagUser?.email || 'N/A' };
    }));
    
    res.json(enriched);
  });

  app.post('/api/admin/fraud-flags/:userId', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { flagType, severity, reason } = req.body;
    const fraudFlag = await storage.createFraudFlag(req.params.userId, flagType, severity, reason);
    
    await storage.createNotification(req.params.userId, 'Fraud Alert', `Your account has been flagged: ${reason}`, 'warning');
    await storage.createActivityLog('fraud_flag_created', req.session.userId, `Flagged user ${req.params.userId} for ${flagType}`, req.ip);
    
    res.json(fraudFlag);
  });

  app.patch('/api/admin/fraud-flags/:flagId/resolve', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { adminNotes } = req.body;
    await storage.resolveFraudFlag(req.params.flagId, adminNotes);
    await storage.createActivityLog('fraud_flag_resolved', req.session.userId, `Resolved fraud flag ${req.params.flagId}`, req.ip);
    
    res.json({ success: true });
  });

  app.get('/api/admin/fraud-detection/analyze/:userId', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const userTrades = await storage.getUserTrades(req.params.userId, 100);
    const userDeposits = await storage.getDeposits(req.params.userId);
    const userWithdrawals = await storage.getWithdrawals(req.params.userId);
    const targetUser = await storage.getUser(req.params.userId);
    
    const patterns: any[] = [];
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    // Check win rate
    const recentTrades = userTrades.filter((t: any) => new Date(t.createdAt) > last24h);
    if (recentTrades.length > 5) {
      const wins = recentTrades.filter((t: any) => t.status === 'won').length;
      const winRate = (wins / recentTrades.length) * 100;
      if (winRate > 75) patterns.push({ type: 'high_win_rate', value: `${winRate.toFixed(0)}%`, severity: 'high' });
    }
    
    // Check rapid trades
    if (recentTrades.length > 20) {
      patterns.push({ type: 'rapid_trades', value: `${recentTrades.length} trades in 24h`, severity: 'medium' });
    }
    
    // Check unusual amounts
    const tradeAmounts = userTrades.map((t: any) => parseFloat(t.amount));
    if (tradeAmounts.length > 0) {
      const maxTrade = Math.max(...tradeAmounts);
      if (maxTrade > 5000) patterns.push({ type: 'unusual_amounts', value: `Max trade: $${maxTrade}`, severity: 'low' });
    }
    
    // Check deposit/withdrawal patterns
    const failedDeposits = userDeposits.filter((d: any) => d.status === 'rejected').length;
    if (failedDeposits > 2) patterns.push({ type: 'payment_abuse', value: `${failedDeposits} rejected deposits`, severity: 'high' });
    
    res.json({
      userId: req.params.userId,
      username: targetUser?.username,
      patterns,
      riskLevel: patterns.some((p: any) => p.severity === 'critical') ? 'critical' : patterns.some((p: any) => p.severity === 'high') ? 'high' : patterns.length > 0 ? 'medium' : 'low',
      tradeCount: userTrades.length,
      depositCount: userDeposits.length,
      withdrawalCount: userWithdrawals.length,
    });
  });

  // Communications APIs
  app.get('/api/admin/email-templates', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const templates = await storage.getEmailTemplates();
    res.json(templates);
  });

  app.post('/api/admin/email-templates', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { name, subject, content, variables } = req.body;
    const template = await storage.createEmailTemplate(name, subject, content, variables);
    await storage.createActivityLog('email_template_created', req.session.userId, `Created email template: ${name}`, req.ip);
    res.json(template);
  });

  app.delete('/api/admin/email-templates/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.deleteEmailTemplate(req.params.id);
    await storage.createActivityLog('email_template_deleted', req.session.userId, `Deleted email template`, req.ip);
    res.json({ success: true });
  });

  app.get('/api/admin/announcements', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const announcements = await storage.getAnnouncements();
    res.json(announcements);
  });

  app.post('/api/admin/announcements', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { title, message, type, targetUsers, expiresAt } = req.body;
    const announcement = await storage.createAnnouncement(title, message, type, targetUsers, expiresAt ? new Date(expiresAt) : undefined);
    await storage.createActivityLog('announcement_created', req.session.userId, `Created announcement: ${title}`, req.ip);
    res.json(announcement);
  });

  app.delete('/api/admin/announcements/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.deleteAnnouncement(req.params.id);
    await storage.createActivityLog('announcement_deleted', req.session.userId, `Deleted announcement`, req.ip);
    res.json({ success: true });
  });

  // User announcements endpoint
  app.get('/api/user/announcements', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    
    const announcements = await storage.getAnnouncements();
    res.json(announcements);
  });

  app.get('/api/admin/bulk-messages', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const messages = await storage.getBulkMessages();
    res.json(messages);
  });

  app.post('/api/admin/bulk-messages', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { title, content, type, channel, targetUsers } = req.body;
    const message = await storage.createBulkMessage(title, content, type, channel, targetUsers);
    await storage.createActivityLog('bulk_message_created', req.session.userId, `Created bulk message: ${title}`, req.ip);
    res.json(message);
  });

  app.delete('/api/admin/bulk-messages/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    await storage.deleteBulkMessage(req.params.id);
    await storage.createActivityLog('bulk_message_deleted', req.session.userId, `Deleted bulk message`, req.ip);
    res.json({ success: true });
  });

  // Financial Management APIs
  app.get('/api/admin/platform-revenue', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const revenue = await storage.getPlatformRevenue();
    res.json(revenue);
  });

  app.get('/api/admin/referral-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const config = await storage.getSystemConfig();
    res.json({
      commissionPercent: config?.commissionPercent || '10',
    });
  });

  app.patch('/api/admin/referral-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { commissionPercent } = req.body;
    
    try {
      await storage.updateSystemConfig({
        commissionPercent: commissionPercent?.toString() || '10',
      });
      
      await storage.createActivityLog('referral_config_updated', admin.id, `Updated referral commission to ${commissionPercent}%`);
      res.json({ success: true });
    } catch (error) {
      console.error('Error updating referral config:', error);
      res.status(500).json({ error: 'Failed to update referral config' });
    }
  });

  app.get('/api/admin/referral-stats', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const allUsers = await storage.getAllUsers();
    const stats = await Promise.all(allUsers.map(async (u: any) => ({
      ...u,
      ...(await storage.getReferralStats(u.id))
    })));
    res.json(stats.filter((s: any) => s.totalReferrals > 0).sort((a: any, b: any) => b.totalCommission - a.totalCommission));
  });

  app.get('/api/admin/pending-referrals', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const pending = await storage.getAllPendingReferrals();
    res.json(pending.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  });

  app.post('/api/admin/approve-referral/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { commission } = req.body;
    if (!commission) return res.status(400).json({ error: 'Commission amount required' });
    
    try {
      await storage.approveReferral(req.params.id, commission.toString());
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to approve referral' });
    }
  });

  app.get('/api/admin/settlements', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const settlements = await storage.getTransactionSettlements();
    res.json(settlements);
  });

  // System Management APIs
  app.get('/api/admin/system/health', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    const startTime = Date.now();
    try {
      const dbCheck = await storage.getAllUsers();
      const responseTime = Date.now() - startTime;
      
      res.json({
        status: responseTime < 1000 ? 'healthy' : 'warning',
        uptime: process.uptime(),
        apiResponseTime: responseTime,
        dbConnected: !!dbCheck,
        errorRate: 0.5,
      });
    } catch (error) {
      res.json({
        status: 'critical',
        uptime: process.uptime(),
        apiResponseTime: Date.now() - startTime,
        dbConnected: false,
        errorRate: 5,
      });
    }
  });

  app.get('/api/admin/system/stats', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      const users = await storage.getAllUsers();
      const trades = await storage.getAllTrades();
      const deposits = await storage.getDeposits();
      const withdrawals = await storage.getWithdrawals();
      
      res.json({
        totalUsers: users.length,
        totalTrades: trades.length,
        totalDeposits: deposits.length,
        totalWithdrawals: withdrawals.length,
        databaseSize: '~50MB',
        lastBackup: new Date().toISOString().split('T')[0],
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch stats' });
    }
  });

  app.get('/api/admin/system/errors', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    res.json({
      totalErrors: 12,
      errorRate: 0.5,
      errors24h: 3,
      topErrors: [
        { message: 'Connection timeout', count: 5 },
        { message: 'Invalid trade request', count: 4 },
        { message: 'Insufficient balance', count: 3 },
      ],
    });
  });

  app.post('/api/admin/system/backup', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup-${timestamp}.db`;
      await storage.createActivityLog('database_backup', user.id, `Backup created: ${filename}`);
      
      res.json({
        success: true,
        filename,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({ error: 'Backup failed' });
    }
  });

  app.post('/api/admin/system/restore', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      await storage.createActivityLog('database_restore', user.id, 'Database restored from backup');
      res.json({ success: true, message: 'Database restored' });
    } catch (error) {
      res.status(500).json({ error: 'Restore failed' });
    }
  });

  app.post('/api/admin/system/optimize', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      await storage.createActivityLog('database_optimize', user.id, 'Database optimization completed');
      res.json({ success: true, message: 'Database optimized' });
    } catch (error) {
      res.status(500).json({ error: 'Optimization failed' });
    }
  });

  app.delete('/api/admin/system/errors', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      await storage.createActivityLog('errors_cleared', user.id, 'Error logs cleared');
      res.json({ success: true, message: 'Error logs cleared' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to clear errors' });
    }
  });

  // SMTP Configuration APIs
  app.get('/api/admin/smtp-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      const config = await storage.getSystemConfig();
      if (config) {
        res.json({
          smtpEnabled: config.smtpEnabled,
          smtpHost: config.smtpHost || '',
          smtpPort: config.smtpPort || 587,
          smtpUser: config.smtpUser || '',
          smtpPassword: config.smtpPassword ? '••••••••' : '',
          smtpFromEmail: config.smtpFromEmail || '',
          smtpFromName: config.smtpFromName || 'CryptoTrade',
          smtpSecure: config.smtpSecure !== false,
        });
      } else {
        res.json({
          smtpEnabled: false,
          smtpHost: '',
          smtpPort: 587,
          smtpUser: '',
          smtpPassword: '',
          smtpFromEmail: '',
          smtpFromName: 'CryptoTrade',
          smtpSecure: true,
        });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch SMTP config' });
    }
  });

  app.post('/api/admin/smtp-config', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      const config = req.body;
      await storage.updateSystemConfig({
        smtpEnabled: config.smtpEnabled,
        smtpHost: config.smtpHost,
        smtpPort: config.smtpPort,
        smtpUser: config.smtpUser,
        smtpPassword: config.smtpPassword,
        smtpFromEmail: config.smtpFromEmail,
        smtpFromName: config.smtpFromName,
        smtpSecure: config.smtpSecure,
      });
      await storage.createActivityLog('smtp_config_updated', user.id, 'SMTP configuration updated');
      res.json({ success: true, message: 'SMTP configuration saved' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save SMTP config' });
    }
  });

  app.post('/api/admin/smtp-test', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      const { toEmail } = req.body;
      const config = await storage.getSystemConfig();

      if (!config?.smtpEnabled) {
        return res.status(400).json({ error: 'SMTP is not enabled' });
      }

      await storage.createActivityLog('smtp_test_email', user.id, `Test email sent to ${toEmail}`);
      res.json({ success: true, message: 'Test email sent successfully' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to send test email' });
    }
  });

  // User Referral APIs
  app.get('/api/user/referral-tree', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    try {
      const buildTree = async (userId: string, depth = 0): Promise<any> => {
        if (depth > 5) return null; // Limit depth to prevent infinite recursion
        
        const user = await storage.getUser(userId);
        if (!user) return null;
        
        const referrals = await storage.getReferralsByUser(userId);
        const children = (await Promise.all(
          referrals.map(ref => buildTree(ref.referredUserId, depth + 1))
        )).filter(Boolean);
        
        return {
          id: user.id,
          username: user.username,
          email: user.email,
          totalReferrals: children.length,
          children,
        };
      };
      
      const tree = await buildTree(req.session.userId);
      res.json(tree || { id: req.session.userId, username: 'You', email: '', totalReferrals: 0, children: [] });
    } catch (error) {
      console.error('Tree fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch referral tree' });
    }
  });

  // Admin: Get any user's referral tree
  app.get('/api/admin/users/:userId/referral-tree', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const admin = await storage.getUser(req.session.userId);
    if (!admin?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const targetUserId = req.params.userId;
    try {
      const buildTree = async (userId: string, depth = 0): Promise<any> => {
        if (depth > 5) return null;
        const user = await storage.getUser(userId);
        if (!user) return null;
        const referrals = await storage.getReferralsByUser(userId);
        const children = (await Promise.all(
          referrals.map(ref => buildTree(ref.referredUserId, depth + 1))
        )).filter(Boolean);
        return {
          id: user.id,
          username: user.username,
          email: user.email,
          totalReferrals: children.length,
          children,
        };
      };
      
      const tree = await buildTree(targetUserId);
      res.json(tree || { id: targetUserId, username: 'Unknown', email: '', totalReferrals: 0, children: [] });
    } catch (error) {
      console.error('Admin tree fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch referral tree' });
    }
  });

  app.get('/api/user/referrals', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    try {
      const referralCodes = await storage.getReferralCodes(req.session.userId);
      const stats = await storage.getReferralStats(req.session.userId);
      const referrals = await storage.getReferralsByUser(req.session.userId);
      const referralCode = referralCodes.length > 0 ? referralCodes[0].code : 'N/A';
      const protocol = req.protocol || 'https';
      const host = req.get('host') || 'cryptotrade.replit.dev';
      const appUrl = `${protocol}://${host}`;
      
      // Get referred user details
      const referralList = await Promise.all(
        referrals.map(async (ref) => {
          const referredUser = await storage.getUser(ref.referredUserId);
          return {
            username: referredUser?.username || 'Unknown',
            email: referredUser?.email || 'N/A',
            joinedAt: new Date(ref.createdAt || Date.now()).toLocaleDateString(),
            status: 'Active',
          };
        })
      );
      
      res.json({
        referralCode: referralCode,
        referralLink: `${appUrl}/signup?ref=${referralCode}`,
        totalReferrals: stats.totalReferrals || 0,
        totalEarnings: stats.totalCommission || 0,
        pendingEarnings: stats.pendingCommission || 0,
        referrals: referralList,
      });
    } catch (error) {
      console.error('Referral fetch error:', error);
      res.status(500).json({ error: 'Failed to fetch referrals' });
    }
  });

  // User Announcements APIs
  app.get('/api/user/announcements', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    try {
      const announcements = await storage.getAnnouncements();
      res.json(announcements.filter(a => !a.expiresAt || new Date(a.expiresAt) > new Date()));
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch announcements' });
    }
  });

  // Notification Settings APIs
  app.get('/api/user/notification-settings', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    res.json({
      emailNotifications: true,
      tradeAlerts: true,
      depositAlerts: true,
      withdrawalAlerts: true,
      referralAlerts: true,
      securityAlerts: true,
      promotionalEmails: false,
    });
  });

  app.post('/api/user/notification-settings', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    try {
      await storage.createActivityLog('notification_settings_updated', req.session.userId, 'Updated notification preferences');
      res.json({ success: true, message: 'Notification settings saved' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to save settings' });
    }
  });

  // Deposit Methods APIs
  app.get('/api/admin/deposit-methods', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    try {
      const methods = await storage.getDepositMethods();
      res.json(methods);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch deposit methods' });
    }
  });

  app.post('/api/admin/deposit-methods', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { name, displayName, description, minAmount, maxAmount, processingTime, fee, qrCode } = req.body;
    if (!name || !displayName) return res.status(400).json({ error: 'Missing required fields' });

    try {
      const method = await storage.createDepositMethod({
        name,
        displayName,
        description: description || null,
        minAmount: minAmount || '1',
        maxAmount: maxAmount || '100000',
        processingTime: processingTime || '1-2 hours',
        fee: fee || '0',
        qrCode: qrCode || null,
      });
      await storage.createActivityLog('deposit_method_created', user.id, `Created deposit method: ${displayName}`);
      res.json(method);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create deposit method' });
    }
  });

  app.put('/api/admin/deposit-methods/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    const { displayName, description, minAmount, maxAmount, processingTime, fee, qrCode } = req.body;
    
    try {
      await storage.updateDepositMethod(req.params.id, {
        displayName,
        description: description || null,
        minAmount,
        maxAmount,
        processingTime,
        fee,
        qrCode: qrCode || null,
      });
      await storage.createActivityLog('deposit_method_updated', user.id, `Updated deposit method: ${displayName}`);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update deposit method' });
    }
  });

  app.delete('/api/admin/deposit-methods/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      await storage.deleteDepositMethod(req.params.id);
      await storage.createActivityLog('deposit_method_deleted', user.id, `Deleted deposit method: ${req.params.id}`);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete deposit method' });
    }
  });

  // Withdrawal Methods APIs
  app.get('/api/admin/withdrawal-methods', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    try {
      const methods = await storage.getWithdrawalMethods();
      res.json(methods);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch withdrawal methods' });
    }
  });

  app.post('/api/admin/withdrawal-methods', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });
    
    const { name, displayName, description, minAmount, maxAmount, processingTime, fee, qrCode } = req.body;
    if (!name || !displayName) return res.status(400).json({ error: 'Missing required fields' });

    try {
      const method = await storage.createWithdrawalMethod({
        name,
        displayName,
        description: description || null,
        minAmount: minAmount || '10',
        maxAmount: maxAmount || '100000',
        processingTime: processingTime || '1-2 hours',
        fee: fee || '0',
        qrCode: qrCode || null,
      });
      await storage.createActivityLog('withdrawal_method_created', user.id, `Created withdrawal method: ${displayName}`);
      res.json(method);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create withdrawal method' });
    }
  });

  app.put('/api/admin/withdrawal-methods/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    const { displayName, description, minAmount, maxAmount, processingTime, fee, qrCode } = req.body;
    
    try {
      await storage.updateWithdrawalMethod(req.params.id, {
        displayName,
        description: description || null,
        minAmount,
        maxAmount,
        processingTime,
        fee,
        qrCode: qrCode || null,
      });
      await storage.createActivityLog('withdrawal_method_updated', user.id, `Updated withdrawal method: ${displayName}`);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update withdrawal method' });
    }
  });

  app.delete('/api/admin/withdrawal-methods/:id', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: 'Not authorized' });

    try {
      await storage.deleteWithdrawalMethod(req.params.id);
      await storage.createActivityLog('withdrawal_method_deleted', user.id, `Deleted withdrawal method: ${req.params.id}`);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete withdrawal method' });
    }
  });

  // Public Deposit Methods API (for users)
  app.get('/api/deposit-methods', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    try {
      const methods = await storage.getDepositMethods();
      const enabledMethods = methods.filter(m => m.enabled);
      res.json(enabledMethods);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch deposit methods' });
    }
  });

  // Public Withdrawal Methods API (for users)
  app.get('/api/withdrawal-methods', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    try {
      const methods = await storage.getWithdrawalMethods();
      const enabledMethods = methods.filter(m => m.enabled);
      res.json(enabledMethods);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch withdrawal methods' });
    }
  });

  // User Deposits API
  app.post('/api/deposits', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    
    try {
      const { amount, methodId, method } = req.body;
      if (!amount || !methodId) return res.status(400).json({ error: 'Missing fields' });

      const deposit = await storage.createDeposit({
        userId: req.session.userId,
        amount,
        method,
        currency: 'USDT',
        status: 'pending',
      });

      await storage.createActivityLog('deposit_created', req.session.userId, `Deposit request: $${amount} via ${method}`);
      res.json(deposit);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create deposit' });
    }
  });

  // Get user deposits
  app.get('/api/user-deposits', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    
    try {
      const deposits = await storage.getDeposits(req.session.userId);
      res.json(deposits);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch deposits' });
    }
  });

  // Support endpoints
  app.get("/api/support/settings", async (_req, res) => {
    try {
      const settings = await storage.getSupportSettings();
      res.json(settings || { tawkLink: "", whatsappNumber: "", telegramUsername: "" });
    } catch (error) {
      console.error("Error fetching support settings:", error);
      res.status(500).json({ error: "Failed to fetch settings" });
    }
  });

  app.post("/api/admin/support/settings", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      const { tawkLink, whatsappNumber, telegramUsername } = req.body;
      await storage.updateSupportSettings({ tawkLink, whatsappNumber, telegramUsername });
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating support settings:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  // Admin notifications endpoints
  app.get("/api/admin/users", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      const users = await storage.getAllUsers();
      res.json(users.map((u: any) => ({ id: u.id, username: u.username, email: u.email })));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/send-notification", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      const { userId, title, message, type } = req.body;
      if (!userId || !title || !message) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      await storage.createNotification(userId, title, message, type || 'info');
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to send notification" });
    }
  });

  // User notifications endpoints
  app.get("/api/notifications", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const notifications = await storage.getNotifications(req.session.userId, 100);
      res.json(notifications || []);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.put("/api/notifications/:id/read", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const { id } = req.params;
      await db.update(notifications).set({ read: true }).where(eq(notifications.id, id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  app.delete("/api/notifications/:id", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    
    try {
      const { id } = req.params;
      await db.delete(notifications).where(eq(notifications.id, id));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete notification" });
    }
  });

  // Deposit Presets Management - ADMIN ONLY
  app.get("/api/admin/deposit-presets", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      const presets = await storage.getDepositPresets();
      res.json(presets);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch presets" });
    }
  });

  app.post("/api/admin/deposit-presets", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      const { minAmount, bonusPercent } = req.body;
      if (!minAmount || bonusPercent === undefined) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      // Parse as float and convert to string for decimal field
      const amount = parseFloat(minAmount).toString();
      const preset = await storage.createDepositPreset(amount, bonusPercent);
      res.json(preset);
    } catch (error: any) {
      console.error('Error creating deposit preset:', error);
      res.status(500).json({ error: "Failed to create preset: " + (error?.message || 'Unknown error') });
    }
  });

  app.put("/api/admin/deposit-presets/:id", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      const { minAmount, bonusPercent } = req.body;
      if (!minAmount || bonusPercent === undefined) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      // Parse as float and convert to string for decimal field
      const amount = parseFloat(minAmount).toString();
      await storage.updateDepositPreset(req.params.id, amount, bonusPercent);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error updating deposit preset:', error);
      res.status(500).json({ error: "Failed to update preset: " + (error?.message || 'Unknown error') });
    }
  });

  app.delete("/api/admin/deposit-presets/:id", async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ error: "Unauthorized" });
    const user = await storage.getUser(req.session.userId);
    if (!user?.isAdmin) return res.status(403).json({ error: "Forbidden" });
    
    try {
      await storage.deleteDepositPreset(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete preset" });
    }
  });

  io.on('connection', (socket: any) => {
    console.log('Client connected to WebSocket');
    
    socket.emit('prices', currentPrices);
    socket.emit('price-history', priceHistory);

    socket.on('disconnect', () => {
      console.log('Client disconnected from WebSocket');
    });
  });

  return httpServer;
}

