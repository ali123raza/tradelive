import { type User, type InsertUser, type CryptoPair, type InsertCryptoPair, type Trade, type InsertTrade, type PlatformSetting, type Deposit, type Withdrawal, type ActivityLog, type SystemConfig, type Notification, type FraudFlag, type EmailTemplate, type Announcement, type BulkMessage, type ReferralCode, type Referral, type PromotionalCode, type PlatformRevenue, type TransactionSettlement, type SupportSettings, type KycVerification, users, cryptoPairs, trades, platformSettings, deposits, withdrawals, activityLogs, systemConfig, notifications, fraudFlags, emailTemplates, announcements, bulkMessages, referralCodes, referrals, promotionalCodes, platformRevenue, transactionSettlements, depositMethods, withdrawalMethods, supportSettings, kycVerifications, depositPresets } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserBalance(userId: string, newBalance: string): Promise<void>;
  updateUserKycStatus(userId: string, status: string): Promise<void>;
  updateUserPhoto(userId: string, photoUrl: string): Promise<void>;
  updateUserPassword(userId: string, hashedPassword: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  
  getCryptoPair(symbol: string): Promise<CryptoPair | undefined>;
  getAllCryptoPairs(): Promise<CryptoPair[]>;
  getEnabledCryptoPairs(): Promise<CryptoPair[]>;
  createCryptoPair(pair: InsertCryptoPair): Promise<CryptoPair>;
  updateCryptoPairPrice(symbol: string, price: string, min: string, max: string): Promise<void>;
  updateCryptoPair(symbol: string, pair: Partial<InsertCryptoPair>): Promise<void>;
  
  createTrade(trade: InsertTrade): Promise<Trade>;
  getActiveTrades(userId: string): Promise<Trade[]>;
  getUserTrades(userId: string, limit?: number): Promise<Trade[]>;
  getAllActiveTrades(): Promise<Trade[]>;
  getAllTrades(): Promise<Trade[]>;
  getTrade(tradeId: string): Promise<Trade | undefined>;
  deleteTrade(tradeId: string): Promise<void>;
  updateTradeStatus(tradeId: string, status: string, exitPrice: string, profit: string): Promise<void>;
  
  getPlatformSetting(key: string): Promise<PlatformSetting | undefined>;
  setPlatformSetting(key: string, value: string): Promise<void>;
  getAllPlatformSettings(): Promise<PlatformSetting[]>;

  createDeposit(deposit: any): Promise<Deposit>;
  getDeposits(userId?: string): Promise<Deposit[]>;
  updateDepositStatus(depositId: string, status: string): Promise<void>;

  createWithdrawal(withdrawal: any): Promise<Withdrawal>;
  getWithdrawals(userId?: string): Promise<Withdrawal[]>;
  updateWithdrawalStatus(withdrawalId: string, status: string): Promise<void>;

  createActivityLog(action: string, userId?: string, details?: string, ipAddress?: string): Promise<void>;
  getActivityLogs(userId?: string, limit?: number): Promise<ActivityLog[]>;

  getSystemConfig(): Promise<SystemConfig | undefined>;
  updateSystemConfig(config: Partial<SystemConfig>): Promise<void>;

  updateUserStatus(userId: string, status: string, reason?: string): Promise<void>;
  updateUserWinRate(userId: string, winRatePercent: number): Promise<void>;
  getUserActivityHistory(userId: string, limit?: number): Promise<any[]>;
  createNotification(userId: string, title: string, message: string, type: string): Promise<Notification>;
  getNotifications(userId: string, limit?: number): Promise<Notification[]>;

  updateSystemConfig(config: Partial<SystemConfig>): Promise<void>;
  getGlobalTradeConfig(): Promise<{ minAmount: number; maxAmount: number; minWinRate: number; maxPayout: number }>;

  getPendingKYC(): Promise<any[]>;
  getApprovedKYC(): Promise<any[]>;
  approveKYC(userId: string): Promise<void>;
  rejectKYC(userId: string, reason: string): Promise<void>;

  createFraudFlag(userId: string, flagType: string, severity: string, reason: string): Promise<FraudFlag>;
  getFraudFlags(userId?: string): Promise<FraudFlag[]>;
  resolveFraudFlag(flagId: string, adminNotes?: string): Promise<void>;

  createEmailTemplate(name: string, subject: string, content: string, variables?: string): Promise<EmailTemplate>;
  getEmailTemplates(): Promise<EmailTemplate[]>;
  updateEmailTemplate(id: string, data: Partial<EmailTemplate>): Promise<void>;
  deleteEmailTemplate(id: string): Promise<void>;

  createAnnouncement(title: string, message: string, type: string, targetUsers?: string, expiresAt?: Date): Promise<Announcement>;
  getAnnouncements(): Promise<Announcement[]>;
  updateAnnouncement(id: string, data: Partial<Announcement>): Promise<void>;
  deleteAnnouncement(id: string): Promise<void>;

  createBulkMessage(title: string, content: string, type: string, channel: string, targetUsers: string): Promise<BulkMessage>;
  getBulkMessages(): Promise<BulkMessage[]>;
  updateBulkMessageStatus(id: string, status: string, sentCount?: number, failedCount?: number): Promise<void>;
  deleteBulkMessage(id: string): Promise<void>;

  createReferralCode(userId: string, code: string, link: string, commissionPercent: string): Promise<ReferralCode>;
  getReferralCodes(userId?: string): Promise<ReferralCode[]>;
  getReferralCodeByCode(code: string): Promise<ReferralCode | undefined>;
  
  createReferral(referrerId: string, referredUserId: string, referralCode: string): Promise<Referral>;
  getReferralsByUser(userId: string): Promise<Referral[]>;
  getReferralStats(userId: string): Promise<any>;
  updateReferralAfterDeposit(referralId: string, depositId: string, commission: string): Promise<void>;
  getAllPendingReferrals(): Promise<any[]>;
  approveReferral(referralId: string, commission: string): Promise<void>;
  
  createPromotionalCode(code: string, discountPercent: number, maxUses?: number, expiresAt?: Date): Promise<PromotionalCode>;
  getPromotionalCodes(): Promise<PromotionalCode[]>;
  updatePromotionalCodeUsage(id: string): Promise<void>;
  deletePromotionalCode(id: string): Promise<void>;
  
  getPlatformRevenue(): Promise<PlatformRevenue[]>;
  recordPlatformRevenue(totalTrades: number, totalVolume: string, feeCollected: string, commissionsPaid: string): Promise<void>;
  
  createTransactionSettlement(userId: string, amount: string, type: string, description?: string): Promise<TransactionSettlement>;
  getTransactionSettlements(userId?: string): Promise<TransactionSettlement[]>;
  processSettlement(id: string): Promise<void>;

  createDepositMethod(data: any): Promise<any>;
  getDepositMethods(): Promise<any[]>;
  updateDepositMethod(id: string, data: any): Promise<void>;
  deleteDepositMethod(id: string): Promise<void>;

  createWithdrawalMethod(data: any): Promise<any>;
  getWithdrawalMethods(): Promise<any[]>;
  updateWithdrawalMethod(id: string, data: any): Promise<void>;
  deleteWithdrawalMethod(id: string): Promise<void>;

  getSupportSettings(): Promise<SupportSettings | undefined>;
  updateSupportSettings(data: { tawkLink: string; whatsappNumber: string; telegramUsername: string }): Promise<void>;

  createKycVerification(data: any): Promise<KycVerification>;
  getKycVerification(userId: string): Promise<KycVerification | undefined>;
  updateKycVerificationStatus(id: string, status: string, rejectionReason?: string): Promise<void>;

  getDepositPresets(): Promise<any[]>;
  createDepositPreset(minAmount: string, bonusPercent: number): Promise<any>;
  updateDepositPreset(id: string, minAmount: string, bonusPercent: number): Promise<void>;
  deleteDepositPreset(id: string): Promise<void>;
}

export class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUserBalance(userId: string, newBalance: string): Promise<void> {
    await db.update(users).set({ balance: newBalance }).where(eq(users.id, userId));
  }

  async updateUserPhoto(userId: string, photoUrl: string): Promise<void> {
    await db.update(users).set({ avatar: photoUrl }).where(eq(users.id, userId));
  }

  async updateUserPassword(userId: string, hashedPassword: string): Promise<void> {
    await db.update(users).set({ password: hashedPassword }).where(eq(users.id, userId));
  }

  async updateUserKycStatus(userId: string, status: string): Promise<void> {
    await db.update(users).set({ kycStatus: status as any }).where(eq(users.id, userId));
  }

  async getCryptoPair(symbol: string): Promise<CryptoPair | undefined> {
    const result = await db.select().from(cryptoPairs).where(eq(cryptoPairs.symbol, symbol)).limit(1);
    return result[0];
  }

  async getAllCryptoPairs(): Promise<CryptoPair[]> {
    return await db.select().from(cryptoPairs).orderBy(cryptoPairs.displayName);
  }

  async getEnabledCryptoPairs(): Promise<CryptoPair[]> {
    return await db.select().from(cryptoPairs).where(eq(cryptoPairs.enabled, true)).orderBy(cryptoPairs.displayName);
  }

  async createCryptoPair(pair: InsertCryptoPair): Promise<CryptoPair> {
    const result = await db.insert(cryptoPairs).values(pair).returning();
    return result[0];
  }

  async updateCryptoPairPrice(symbol: string, price: string, min: string, max: string): Promise<void> {
    await db.update(cryptoPairs).set({
      currentPrice: price,
      minPrice: min,
      maxPrice: max,
      lastUpdated: new Date(),
    }).where(eq(cryptoPairs.symbol, symbol));
  }

  async updateCryptoPair(symbol: string, pair: Partial<InsertCryptoPair>): Promise<void> {
    const updateData: any = { lastUpdated: new Date() };
    
    if (pair.minTradeAmount !== undefined && pair.minTradeAmount !== null) {
      updateData.minTradeAmount = String(pair.minTradeAmount);
    }
    if (pair.maxTradeAmount !== undefined && pair.maxTradeAmount !== null) {
      updateData.maxTradeAmount = String(pair.maxTradeAmount);
    }
    if (pair.winRatePercent !== undefined && pair.winRatePercent !== null) {
      updateData.winRatePercent = typeof pair.winRatePercent === 'number' 
        ? pair.winRatePercent 
        : parseInt(pair.winRatePercent as string);
    }
    if (pair.payoutPercentage !== undefined && pair.payoutPercentage !== null) {
      updateData.payoutPercentage = typeof pair.payoutPercentage === 'number' 
        ? pair.payoutPercentage 
        : parseInt(pair.payoutPercentage as string);
    }
    if (pair.displayName !== undefined) updateData.displayName = pair.displayName;
    if (pair.enabled !== undefined) updateData.enabled = pair.enabled;
    if (pair.currentPrice !== undefined) updateData.currentPrice = pair.currentPrice;
    if (pair.minPrice !== undefined) updateData.minPrice = pair.minPrice;
    if (pair.maxPrice !== undefined) updateData.maxPrice = pair.maxPrice;
    
    console.log('Updating crypto pair:', symbol, 'with data:', updateData);
    await db.update(cryptoPairs).set(updateData).where(eq(cryptoPairs.symbol, symbol));
    console.log('Crypto pair updated successfully:', symbol);
  }

  async createTrade(trade: InsertTrade): Promise<Trade> {
    const result = await db.insert(trades).values(trade).returning();
    return result[0];
  }

  async getActiveTrades(userId: string): Promise<Trade[]> {
    return await db.select().from(trades)
      .where(and(eq(trades.userId, userId), eq(trades.status, 'active')))
      .orderBy(desc(trades.createdAt));
  }

  async getUserTrades(userId: string, limit: number = 50): Promise<Trade[]> {
    return await db.select().from(trades)
      .where(eq(trades.userId, userId))
      .orderBy(desc(trades.createdAt))
      .limit(limit);
  }

  async getAllActiveTrades(): Promise<Trade[]> {
    return await db.select().from(trades)
      .where(eq(trades.status, 'active'))
      .orderBy(desc(trades.createdAt));
  }

  async getAllTrades(): Promise<Trade[]> {
    return await db.select().from(trades).orderBy(desc(trades.createdAt));
  }

  async getTrade(tradeId: string): Promise<Trade | undefined> {
    const result = await db.select().from(trades).where(eq(trades.id, tradeId)).limit(1);
    return result[0];
  }

  async deleteTrade(tradeId: string): Promise<void> {
    await db.update(trades).set({ status: 'lost' as any }).where(eq(trades.id, tradeId));
  }

  async updateTradeStatus(tradeId: string, status: string, exitPrice: string, profit: string): Promise<void> {
    await db.update(trades).set({
      status: status as any,
      exitPrice,
      profit,
      closedAt: new Date(),
    }).where(eq(trades.id, tradeId));
  }

  async getPlatformSetting(key: string): Promise<PlatformSetting | undefined> {
    const result = await db.select().from(platformSettings)
      .where(eq(platformSettings.key, key))
      .limit(1);
    return result[0];
  }

  async setPlatformSetting(key: string, value: string): Promise<void> {
    const existing = await this.getPlatformSetting(key);
    if (existing) {
      await db.update(platformSettings)
        .set({ value, updatedAt: new Date() })
        .where(eq(platformSettings.key, key));
    } else {
      await db.insert(platformSettings).values({ key, value });
    }
  }

  async getAllPlatformSettings(): Promise<PlatformSetting[]> {
    return await db.select().from(platformSettings);
  }

  async createDeposit(deposit: any): Promise<Deposit> {
    const result = await db.insert(deposits).values(deposit).returning();
    return result[0];
  }

  async getDeposits(userId?: string): Promise<Deposit[]> {
    if (userId) {
      return await db.select().from(deposits).where(eq(deposits.userId, userId)).orderBy(desc(deposits.createdAt));
    }
    return await db.select().from(deposits).orderBy(desc(deposits.createdAt));
  }

  async updateDepositStatus(depositId: string, status: string, proofUrl?: string | null): Promise<void> {
    const updates: any = { status: status as any, completedAt: new Date() };
    if (proofUrl !== undefined) {
      updates.proofUrl = proofUrl;
    }
    await db.update(deposits).set(updates).where(eq(deposits.id, depositId));
  }

  async createWithdrawal(withdrawal: any): Promise<Withdrawal> {
    const result = await db.insert(withdrawals).values(withdrawal).returning();
    return result[0];
  }

  async getWithdrawals(userId?: string): Promise<Withdrawal[]> {
    if (userId) {
      return await db.select().from(withdrawals).where(eq(withdrawals.userId, userId)).orderBy(desc(withdrawals.createdAt));
    }
    return await db.select().from(withdrawals).orderBy(desc(withdrawals.createdAt));
  }

  async updateWithdrawalStatus(withdrawalId: string, status: string): Promise<void> {
    await db.update(withdrawals).set({ status: status as any, completedAt: new Date() }).where(eq(withdrawals.id, withdrawalId));
  }

  async createActivityLog(action: string, userId?: string, details?: string, ipAddress?: string): Promise<void> {
    await db.insert(activityLogs).values({ action, userId, details, ipAddress });
  }

  async getActivityLogs(userId?: string, limit: number = 100): Promise<ActivityLog[]> {
    if (userId) {
      return await db.select().from(activityLogs).where(eq(activityLogs.userId, userId)).orderBy(desc(activityLogs.createdAt)).limit(limit);
    }
    return await db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit);
  }

  async getSystemConfig(): Promise<SystemConfig | undefined> {
    const result = await db.select().from(systemConfig).limit(1);
    return result[0];
  }

  async updateSystemConfig(config: Partial<SystemConfig>): Promise<void> {
    const existing = await this.getSystemConfig();
    if (existing) {
      await db.update(systemConfig).set({ ...config, updatedAt: new Date() }).where(eq(systemConfig.id, existing.id));
    } else {
      await db.insert(systemConfig).values({ ...config } as any);
    }
  }

  async updateUserStatus(userId: string, status: string, reason?: string): Promise<void> {
    await db.update(users).set({ 
      accountStatus: status as any,
      suspensionReason: reason || null
    }).where(eq(users.id, userId));
  }

  async updateUserWinRate(userId: string, winRatePercent: number): Promise<void> {
    await db.update(users).set({ 
      winRatePercent: Math.max(0, Math.min(100, winRatePercent))
    }).where(eq(users.id, userId));
  }

  async getUserActivityHistory(userId: string, limit: number = 50): Promise<any[]> {
    const userTrades = await db.select().from(trades)
      .where(eq(trades.userId, userId))
      .orderBy(desc(trades.createdAt))
      .limit(limit);
    
    const logs = await db.select().from(activityLogs)
      .where(eq(activityLogs.userId, userId))
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);

    return [
      ...logs.map(l => ({ type: 'activity', ...l })),
      ...userTrades.map(t => ({ type: 'trade', ...t }))
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, limit);
  }

  async createNotification(userId: string, title: string, message: string, type: string): Promise<Notification> {
    const result = await db.insert(notifications).values({ userId, title, message, type: type as any }).returning();
    return result[0];
  }

  async getNotifications(userId: string, limit: number = 50): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit);
  }

  async getGlobalTradeConfig(): Promise<{ minAmount: number; maxAmount: number; minWinRate: number; maxPayout: number }> {
    const config = await this.getSystemConfig();
    return {
      minAmount: parseFloat(config?.globalMinTradeAmount || "1"),
      maxAmount: parseFloat(config?.globalMaxTradeAmount || "50000"),
      minWinRate: config?.globalWinRatePercent || 42,
      maxPayout: config?.globalPayoutPercentage || 85,
    };
  }

  async getPendingKYC(): Promise<any[]> {
    return await db.select().from(users).where(eq(users.kycStatus, 'pending'));
  }

  async getApprovedKYC(): Promise<any[]> {
    return await db.select().from(users).where(eq(users.kycStatus, 'verified'));
  }

  async approveKYC(userId: string): Promise<void> {
    await db.update(users).set({ kycStatus: 'verified' }).where(eq(users.id, userId));
  }

  async rejectKYC(userId: string, reason: string): Promise<void> {
    await db.update(users).set({ kycStatus: 'rejected', suspensionReason: reason }).where(eq(users.id, userId));
  }

  async createFraudFlag(userId: string, flagType: string, severity: string, reason: string): Promise<FraudFlag> {
    const result = await db.insert(fraudFlags).values({ userId, flagType: flagType as any, severity: severity as any, reason }).returning();
    return result[0];
  }

  async getFraudFlags(userId?: string): Promise<FraudFlag[]> {
    if (userId) {
      return await db.select().from(fraudFlags).where(eq(fraudFlags.userId, userId)).orderBy(desc(fraudFlags.createdAt));
    }
    return await db.select().from(fraudFlags).orderBy(desc(fraudFlags.createdAt));
  }

  async resolveFraudFlag(flagId: string, adminNotes?: string): Promise<void> {
    await db.update(fraudFlags).set({ resolved: true, adminNotes: adminNotes || null, resolvedAt: new Date() }).where(eq(fraudFlags.id, flagId));
  }

  async createEmailTemplate(name: string, subject: string, content: string, variables?: string): Promise<EmailTemplate> {
    const result = await db.insert(emailTemplates).values({ name, subject, content, variables: variables || '[]' }).returning();
    return result[0];
  }

  async getEmailTemplates(): Promise<EmailTemplate[]> {
    return await db.select().from(emailTemplates).orderBy(desc(emailTemplates.createdAt));
  }

  async updateEmailTemplate(id: string, data: Partial<EmailTemplate>): Promise<void> {
    await db.update(emailTemplates).set({ ...data, updatedAt: new Date() }).where(eq(emailTemplates.id, id));
  }

  async deleteEmailTemplate(id: string): Promise<void> {
    await db.delete(emailTemplates).where(eq(emailTemplates.id, id));
  }

  async createAnnouncement(title: string, message: string, type: string, targetUsers?: string, expiresAt?: Date): Promise<Announcement> {
    const result = await db.insert(announcements).values({ title, message, type: type as any, targetUsers: targetUsers || 'all', expiresAt }).returning();
    return result[0];
  }

  async getAnnouncements(): Promise<Announcement[]> {
    return await db.select().from(announcements).orderBy(desc(announcements.createdAt));
  }

  async updateAnnouncement(id: string, data: Partial<Announcement>): Promise<void> {
    await db.update(announcements).set(data).where(eq(announcements.id, id));
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await db.delete(announcements).where(eq(announcements.id, id));
  }

  async createBulkMessage(title: string, content: string, type: string, channel: string, targetUsers: string): Promise<BulkMessage> {
    const result = await db.insert(bulkMessages).values({ title, content, type: type as any, channel: channel as any, targetUsers: targetUsers || 'all' }).returning();
    return result[0];
  }

  async getBulkMessages(): Promise<BulkMessage[]> {
    return await db.select().from(bulkMessages).orderBy(desc(bulkMessages.createdAt));
  }

  async updateBulkMessageStatus(id: string, status: string, sentCount?: number, failedCount?: number): Promise<void> {
    const data: any = { status: status as any };
    if (sentCount !== undefined) data.sentCount = sentCount;
    if (failedCount !== undefined) data.failedCount = failedCount;
    if (status === 'sent') data.sentAt = new Date();
    await db.update(bulkMessages).set(data).where(eq(bulkMessages.id, id));
  }

  async deleteBulkMessage(id: string): Promise<void> {
    await db.delete(bulkMessages).where(eq(bulkMessages.id, id));
  }

  async createReferralCode(userId: string, code: string, link: string, commissionPercent: string): Promise<ReferralCode> {
    const result = await db.insert(referralCodes).values({ userId, code, link, commissionPercent: commissionPercent as any }).returning();
    return result[0];
  }

  async getReferralCodes(userId?: string): Promise<ReferralCode[]> {
    if (userId) return await db.select().from(referralCodes).where(eq(referralCodes.userId, userId));
    return await db.select().from(referralCodes).orderBy(desc(referralCodes.createdAt));
  }

  async getReferralCodeByCode(code: string): Promise<ReferralCode | undefined> {
    const upperCode = code.toUpperCase();
    const result = await db.select().from(referralCodes).where(eq(referralCodes.code, upperCode)).limit(1);
    return result[0];
  }

  async createReferral(referrerId: string, referredUserId: string, referralCode: string): Promise<Referral> {
    const result = await db.insert(referrals).values({ referrerId, referredUserId, referralCode }).returning();
    const code = await db.select().from(referralCodes).where(eq(referralCodes.code, referralCode)).limit(1);
    if (code[0]) await db.update(referralCodes).set({ timesUsed: (code[0].timesUsed + 1) }).where(eq(referralCodes.code, referralCode));
    return result[0];
  }

  async getReferralsByUser(userId: string): Promise<Referral[]> {
    return await db.select().from(referrals).where(eq(referrals.referrerId, userId));
  }

  async getReferralStats(userId: string): Promise<any> {
    const userReferrals = await this.getReferralsByUser(userId);
    const totalCommission = userReferrals.reduce((sum, r) => sum + parseFloat(r.commission), 0);
    return {
      totalReferrals: userReferrals.length,
      totalCommission,
      commissionsPaid: userReferrals.filter(r => r.commissionPaid).length,
      pendingCommission: userReferrals.filter(r => !r.commissionPaid).length,
    };
  }

  async updateReferralAfterDeposit(referralId: string, depositId: string, commission: string): Promise<void> {
    await db.update(referrals).set({
      depositId,
      commission: commission as any,
      commissionPaid: true,
      status: 'paid',
      paidAt: new Date(),
    }).where(eq(referrals.id, referralId));
  }

  async getAllPendingReferrals(): Promise<any[]> {
    const pending = await db.select().from(referrals).where(eq(referrals.status, 'pending'));
    const result = await Promise.all(pending.map(async (ref: any) => {
      const referrer = await this.getUser(ref.referrerId);
      const referred = await this.getUser(ref.referredUserId);
      return { ...ref, referrerUsername: referrer?.username, referredUsername: referred?.username };
    }));
    return result;
  }

  async approveReferral(referralId: string, commission: string): Promise<void> {
    await db.update(referrals).set({
      commission: commission as any,
      commissionPaid: true,
      status: 'paid',
      paidAt: new Date(),
    }).where(eq(referrals.id, referralId));
  }

  async createPromotionalCode(code: string, discountPercent: number, maxUses?: number, expiresAt?: Date): Promise<PromotionalCode> {
    const result = await db.insert(promotionalCodes).values({ code, discountPercent, maxUses, expiresAt }).returning();
    return result[0];
  }

  async getPromotionalCodes(): Promise<PromotionalCode[]> {
    return await db.select().from(promotionalCodes).orderBy(desc(promotionalCodes.createdAt));
  }

  async updatePromotionalCodeUsage(id: string): Promise<void> {
    const code = await db.select().from(promotionalCodes).where(eq(promotionalCodes.id, id)).limit(1);
    if (code[0]) await db.update(promotionalCodes).set({ timesUsed: (code[0].timesUsed + 1) }).where(eq(promotionalCodes.id, id));
  }

  async deletePromotionalCode(id: string): Promise<void> {
    await db.delete(promotionalCodes).where(eq(promotionalCodes.id, id));
  }

  async getPlatformRevenue(): Promise<PlatformRevenue[]> {
    return await db.select().from(platformRevenue).orderBy(desc(platformRevenue.date));
  }

  async recordPlatformRevenue(totalTrades: number, totalVolume: string, feeCollected: string, commissionsPaid: string): Promise<void> {
    const netRevenue = parseFloat(feeCollected) - parseFloat(commissionsPaid);
    await db.insert(platformRevenue).values({ totalTrades, totalTradeVolume: totalVolume as any, platformFeeCollected: feeCollected as any, totalCommissionsPaid: commissionsPaid as any, netRevenue: netRevenue.toString() as any });
  }

  async createTransactionSettlement(userId: string, amount: string, type: string, description?: string): Promise<TransactionSettlement> {
    const result = await db.insert(transactionSettlements).values({ userId, amount: amount as any, type: type as any, description }).returning();
    return result[0];
  }

  async getTransactionSettlements(userId?: string): Promise<TransactionSettlement[]> {
    if (userId) return await db.select().from(transactionSettlements).where(eq(transactionSettlements.userId, userId)).orderBy(desc(transactionSettlements.createdAt));
    return await db.select().from(transactionSettlements).orderBy(desc(transactionSettlements.createdAt));
  }

  async processSettlement(id: string): Promise<void> {
    await db.update(transactionSettlements).set({ status: 'processed', processedAt: new Date() }).where(eq(transactionSettlements.id, id));
  }

  async createDepositMethod(data: any): Promise<any> {
    const result = await db.insert(depositMethods).values(data).returning();
    return result[0];
  }

  async getDepositMethods(): Promise<any[]> {
    return await db.select().from(depositMethods).orderBy(desc(depositMethods.createdAt));
  }

  async updateDepositMethod(id: string, data: any): Promise<void> {
    await db.update(depositMethods).set({ ...data, updatedAt: new Date() }).where(eq(depositMethods.id, id));
  }

  async deleteDepositMethod(id: string): Promise<void> {
    await db.delete(depositMethods).where(eq(depositMethods.id, id));
  }

  async createWithdrawalMethod(data: any): Promise<any> {
    const result = await db.insert(withdrawalMethods).values(data).returning();
    return result[0];
  }

  async getWithdrawalMethods(): Promise<any[]> {
    return await db.select().from(withdrawalMethods).orderBy(desc(withdrawalMethods.createdAt));
  }

  async updateWithdrawalMethod(id: string, data: any): Promise<void> {
    await db.update(withdrawalMethods).set({ ...data, updatedAt: new Date() }).where(eq(withdrawalMethods.id, id));
  }

  async deleteWithdrawalMethod(id: string): Promise<void> {
    await db.delete(withdrawalMethods).where(eq(withdrawalMethods.id, id));
  }

  async getSupportSettings(): Promise<SupportSettings | undefined> {
    const result = await db.select().from(supportSettings).limit(1);
    return result[0];
  }

  async updateSupportSettings(data: { tawkLink: string; whatsappNumber: string; telegramUsername: string }): Promise<void> {
    const existing = await this.getSupportSettings();
    if (existing) {
      await db.update(supportSettings).set({ ...data, updatedAt: new Date() }).where(eq(supportSettings.id, existing.id));
    } else {
      await db.insert(supportSettings).values({ ...data });
    }
  }

  async createKycVerification(data: any): Promise<KycVerification> {
    const result = await db.insert(kycVerifications).values(data).returning();
    return result[0];
  }

  async getKycVerification(userId: string): Promise<KycVerification | undefined> {
    const result = await db.select().from(kycVerifications).where(eq(kycVerifications.userId, userId)).orderBy(desc(kycVerifications.createdAt)).limit(1);
    return result[0];
  }

  async updateKycVerificationStatus(id: string, status: string, rejectionReason?: string): Promise<void> {
    const updateData: any = { status: status as any, updatedAt: new Date() };
    if (status === 'approved') {
      updateData.approvedAt = new Date();
      updateData.expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    }
    if (rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }
    await db.update(kycVerifications).set(updateData).where(eq(kycVerifications.id, id));
  }

  async getDepositPresets(): Promise<any[]> {
    return await db.select().from(depositPresets).orderBy(depositPresets.minAmount);
  }

  async createDepositPreset(minAmount: string, bonusPercent: number): Promise<any> {
    const result = await db.insert(depositPresets).values({ minAmount: minAmount as any, bonusPercent, active: true }).returning();
    return result[0];
  }

  async updateDepositPreset(id: string, minAmount: string, bonusPercent: number): Promise<void> {
    await db.update(depositPresets).set({ minAmount: minAmount as any, bonusPercent, updatedAt: new Date() }).where(eq(depositPresets.id, id));
  }

  async deleteDepositPreset(id: string): Promise<void> {
    await db.delete(depositPresets).where(eq(depositPresets.id, id));
  }
}

export const storage = new DbStorage();
