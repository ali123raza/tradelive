import { sql } from "drizzle-orm";
import { mysqlTable, text, varchar, decimal, timestamp, boolean, int } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  uid: text("uid").unique(),
  balance: decimal("balance", { precision: 15, scale: 2 }).notNull().default("0.00"),
  creditScore: int("credit_score").notNull().default(100),
  winRatePercent: int("win_rate_percent").notNull().default(50),
  avatar: text("avatar"),
  isAdmin: boolean("is_admin").notNull().default(false),
  bonusReceivedAt: timestamp("bonus_received_at"),
  kycStatus: text("kyc_status", { enum: ['not_submitted', 'pending', 'verified', 'rejected'] })
    .notNull().default('not_submitted'),
  accountStatus: text("account_status", { enum: ['active', 'suspended', 'banned'] }).notNull().default('active'),
  suspensionReason: text("suspension_reason"),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notifications = mysqlTable("notifications", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type", { enum: ['info', 'warning', 'success', 'error'] }).notNull(),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});


export const cryptoPairs = mysqlTable("crypto_pairs", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  symbol: text("symbol").notNull().unique(),
  displayName: text("display_name").notNull(),
  baseSymbol: text("base_symbol").notNull(),
  quoteSymbol: text("quote_symbol").notNull(),
  currentPrice: decimal("current_price", { precision: 20, scale: 8 }).notNull(),
  minPrice: decimal("min_price", { precision: 20, scale: 8 }).notNull(),
  maxPrice: decimal("max_price", { precision: 20, scale: 8 }).notNull(),
  coinGeckoId: text("coin_gecko_id").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  minTradeAmount: decimal("min_trade_amount", { precision: 15, scale: 2 }).default("1"),
  maxTradeAmount: decimal("max_trade_amount", { precision: 15, scale: 2 }).default("10000"),
  winRatePercent: int("win_rate_percent").default(42),
  payoutPercentage: int("payout_percentage").default(85),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const trades = mysqlTable("trades", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  asset: text("asset").notNull(),
  direction: text("direction", { enum: ['up', 'down'] }).notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  entryPrice: decimal("entry_price", { precision: 20, scale: 8 }).notNull(),
  exitPrice: decimal("exit_price", { precision: 20, scale: 8 }),
  duration: int("duration").notNull(),
  status: text("status", { enum: ['active', 'won', 'lost'] }).notNull().default('active'),
  profit: decimal("profit", { precision: 15, scale: 2 }),
  expiresAt: timestamp("expires_at").notNull(),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const platformSettings = mysqlTable("platform_settings", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const deposits = mysqlTable("deposits", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  currency: text("currency").notNull().default('USDT'),
  method: text("method", { enum: ['manual', 'crypto_wallet', 'bank_transfer', 'card'] }).notNull(),
  status: text("status", { enum: ['pending', 'completed', 'rejected'] }).notNull().default('pending'),
  txHash: text("tx_hash"),
  proofUrl: text("proof_url"),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const withdrawals = mysqlTable("withdrawals", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  currency: text("currency").notNull().default('USDT'),
  method: text("method", { enum: ['manual', 'crypto_wallet', 'bank_transfer', 'card'] }).notNull(),
  destination: text("destination").notNull(),
  status: text("status", { enum: ['pending', 'completed', 'rejected'] }).notNull().default('pending'),
  txHash: text("tx_hash"),
  fee: decimal("fee", { precision: 15, scale: 2 }).default('0'),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const depositPresets = mysqlTable("deposit_presets", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  minAmount: decimal("min_amount", { precision: 15, scale: 2 }).notNull(),
  bonusPercent: int("bonus_percent").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const depositMethods = mysqlTable("deposit_methods", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  enabled: boolean("enabled").notNull().default(true),
  currency: text("currency").default("USDT"),
  symbol: text("symbol").default("$"),
  exchangeRate: decimal("exchange_rate", { precision: 20, scale: 8 }).default("1"),
  minAmount: decimal("min_amount", { precision: 15, scale: 2 }).default("1"),
  maxAmount: decimal("max_amount", { precision: 15, scale: 2 }).default("100000"),
  processingTime: text("processing_time").default("1-2 hours"),
  fee: decimal("fee", { precision: 5, scale: 2 }).default("0"),
  paymentAddressType: text("payment_address_type"),
  paymentAddress: text("payment_address"),
  icon: text("icon").default("wallet"),
  qrCode: text("qr_code"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const withdrawalMethods = mysqlTable("withdrawal_methods", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description"),
  enabled: boolean("enabled").notNull().default(true),
  currency: text("currency").default("USDT"),
  symbol: text("symbol").default("$"),
  exchangeRate: decimal("exchange_rate", { precision: 20, scale: 8 }).default("1"),
  minAmount: decimal("min_amount", { precision: 15, scale: 2 }).default("10"),
  maxAmount: decimal("max_amount", { precision: 15, scale: 2 }).default("100000"),
  processingTime: text("processing_time").default("1-2 hours"),
  fee: decimal("fee", { precision: 5, scale: 2 }).default("0"),
  paymentAddressType: text("payment_address_type"),
  paymentAddress: text("payment_address"),
  icon: text("icon").default("send"),
  qrCode: text("qr_code"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const activityLogs = mysqlTable("activity_logs", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).references(() => users.id, { onDelete: 'cascade' }),
  action: text("action").notNull(),
  details: text("details"),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const systemConfig = mysqlTable("system_config", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  siteName: text("site_name").notNull().default('CryptoTrade'),
  logoUrl: text("logo_url"),
  faviconUrl: text("favicon_url"),
  headerColor: text("header_color").default('#000000'),
  footerText: text("footer_text"),
  socialLinks: text("social_links"),
  contactEmail: text("contact_email"),
  supportUrl: text("support_url"),
  termsUrl: text("terms_url"),
  privacyUrl: text("privacy_url"),
  maintenanceMode: boolean("maintenance_mode").default(false),
  tradingPaused: boolean("trading_paused").default(false),
  maxWithdrawalAmount: decimal("max_withdrawal_amount", { precision: 15, scale: 2 }).default('100000'),
  minWithdrawalAmount: decimal("min_withdrawal_amount", { precision: 15, scale: 2 }).default('10'),
  globalMinTradeAmount: decimal("global_min_trade_amount", { precision: 15, scale: 2 }).default("1"),
  globalMaxTradeAmount: decimal("global_max_trade_amount", { precision: 15, scale: 2 }).default("50000"),
  globalWinRatePercent: int("global_win_rate_percent").default(42),
  globalPayoutPercentage: int("global_payout_percentage").default(85),
  tradingStartHour: int("trading_start_hour").default(0),
  tradingEndHour: int("trading_end_hour").default(24),
  tradingDaysOfWeek: text("trading_days_of_week").default('[0,1,2,3,4,5,6]'),
  referralSignupMode: text("referral_signup_mode", { enum: ['optional', 'required'] }).default('optional'),
  referralBonusAmount: decimal("referral_bonus_amount", { precision: 15, scale: 2 }).default('10'),
  commissionPercent: int("commission_percent").default(10),
  depositReferralBonus: varchar("deposit_referral_bonus", { length: 10 }).default('10.00'),
  tradingReferralBonus: varchar("trading_referral_bonus", { length: 10 }).default('3.00'),
  smtpEnabled: boolean("smtp_enabled").default(false),
  smtpHost: text("smtp_host"),
  smtpPort: int("smtp_port").default(587),
  smtpUser: text("smtp_user"),
  smtpPassword: text("smtp_password"),
  smtpFromEmail: text("smtp_from_email"),
  smtpFromName: text("smtp_from_name").default('CryptoTrade'),
  smtpSecure: boolean("smtp_secure").default(true),
  requireKyc: boolean("require_kyc").default(false),
  maxRetries: int("max_retries").default(3),
  verificationTimeout: int("verification_timeout").default(7),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const fraudFlags = mysqlTable("fraud_flags", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  flagType: text("flag_type", { enum: ['high_win_rate', 'rapid_trades', 'unusual_amounts', 'multiple_accounts', 'payment_abuse', 'suspicious_pattern'] }).notNull(),
  severity: text("severity", { enum: ['low', 'medium', 'high', 'critical'] }).notNull().default('medium'),
  reason: text("reason").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  adminNotes: text("admin_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const emailTemplates = mysqlTable("email_templates", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  name: text("name").notNull().unique(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  description: text("description"),
  variables: text("variables").default('[]'),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const announcements = mysqlTable("announcements", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type", { enum: ['info', 'warning', 'success', 'error', 'promotion'] }).notNull().default('info'),
  targetUsers: text("target_users").notNull().default('all'),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const bulkMessages = mysqlTable("bulk_messages", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  title: text("title").notNull(),
  content: text("content").notNull(),
  type: text("type", { enum: ['alert', 'announcement', 'promotion'] }).notNull(),
  channel: text("channel", { enum: ['in_app', 'email', 'sms'] }).notNull(),
  targetUsers: text("target_users").notNull(),
  status: text("status", { enum: ['draft', 'scheduled', 'sent', 'failed'] }).notNull().default('draft'),
  sentCount: int("sent_count").default(0),
  failedCount: int("failed_count").default(0),
  scheduledFor: timestamp("scheduled_for"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  sentAt: timestamp("sent_at"),
});

export const referralCodes = mysqlTable("referral_codes", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  code: text("code").notNull().unique(),
  link: text("link").notNull(),
  commissionPercent: decimal("commission_percent", { precision: 5, scale: 2 }).notNull().default("10"),
  timesUsed: int("times_used").notNull().default(0),
  totalCommission: decimal("total_commission", { precision: 15, scale: 2 }).notNull().default("0"),
  active: boolean("active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const referrals = mysqlTable("referrals", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  referrerId: varchar("referrer_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  referredUserId: varchar("referred_user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  referralCode: text("referral_code").notNull(),
  depositId: varchar("deposit_id", { length: 36 }).references(() => deposits.id, { onDelete: 'set null' }),
  commission: decimal("commission", { precision: 15, scale: 2 }).notNull().default("0"),
  commissionPaid: boolean("commission_paid").notNull().default(false),
  status: text("status", { enum: ['pending', 'paid', 'cancelled'] }).notNull().default('pending'),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const promotionalCodes = mysqlTable("promotional_codes", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  code: text("code").notNull().unique(),
  discountPercent: int("discount_percent").notNull(),
  discountAmount: decimal("discount_amount", { precision: 15, scale: 2 }),
  maxUses: int("max_uses"),
  timesUsed: int("times_used").notNull().default(0),
  expiresAt: timestamp("expires_at"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const platformRevenue = mysqlTable("platform_revenue", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  date: timestamp("date").notNull().defaultNow(),
  totalTrades: int("total_trades").notNull().default(0),
  totalTradeVolume: decimal("total_trade_volume", { precision: 18, scale: 2 }).notNull().default("0"),
  platformFeePercent: decimal("platform_fee_percent", { precision: 5, scale: 2 }).notNull().default("5"),
  platformFeeCollected: decimal("platform_fee_collected", { precision: 15, scale: 2 }).notNull().default("0"),
  totalCommissionsPaid: decimal("total_commissions_paid", { precision: 15, scale: 2 }).notNull().default("0"),
  netRevenue: decimal("net_revenue", { precision: 15, scale: 2 }).notNull().default("0"),
});

export const transactionSettlements = mysqlTable("transaction_settlements", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  type: text("type", { enum: ['commission', 'deposit', 'withdrawal', 'fee', 'adjustment'] }).notNull(),
  status: text("status", { enum: ['pending', 'processed', 'failed'] }).notNull().default('pending'),
  description: text("description"),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const kycVerifications = mysqlTable("kyc_verifications", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  documentType: text("document_type", { enum: ['passport', 'id_card', 'drivers_license', 'national_id'] }).notNull(),
  documentNumber: text("document_number").notNull(),
  frontImageUrl: text("front_image_url").notNull(),
  backImageUrl: text("back_image_url"),
  selfieUrl: text("selfie_url"),
  fullName: text("full_name").notNull(),
  dateOfBirth: timestamp("date_of_birth"),
  address: text("address"),
  city: text("city"),
  country: text("country"),
  zipCode: text("zip_code"),
  status: text("status", { enum: ['pending', 'approved', 'rejected', 'expired'] }).notNull().default('pending'),
  rejectionReason: text("rejection_reason"),
  verificationAttempts: int("verification_attempts").notNull().default(1),
  maxAttemptsReached: boolean("max_attempts_reached").notNull().default(false),
  approvedAt: timestamp("approved_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const supportMessages = mysqlTable("support_messages", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  adminId: varchar("admin_id", { length: 36 }).references(() => users.id, { onDelete: 'set null' }),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  category: text("category", { enum: ['technical', 'account', 'payment', 'kyc', 'referral', 'other'] }).notNull(),
  status: text("status", { enum: ['open', 'in_progress', 'resolved', 'closed'] }).notNull().default('open'),
  attachmentUrl: text("attachment_url"),
  response: text("response"),
  priority: text("priority", { enum: ['low', 'medium', 'high', 'urgent'] }).notNull().default('medium'),
  respondedAt: timestamp("responded_at"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const backupRestoreHistory = mysqlTable("backup_restore_history", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  adminId: varchar("admin_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text("type", { enum: ['backup', 'restore'] }).notNull(),
  status: text("status", { enum: ['pending', 'completed', 'failed'] }).notNull().default('pending'),
  backupName: text("backup_name"),
  backupSize: text("backup_size"),
  storageLocation: text("storage_location"),
  description: text("description"),
  errorMessage: text("error_message"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentProofs = mysqlTable("payment_proofs", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  depositId: varchar("deposit_id", { length: 36 }).notNull().references(() => deposits.id, { onDelete: 'cascade' }),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  proofUrl: text("proof_url").notNull(),
  proofType: text("proof_type", { enum: ['screenshot', 'bank_statement', 'receipt', 'transaction_hash'] }).notNull(),
  fileSize: int("file_size"),
  verificationStatus: text("verification_status", { enum: ['pending', 'verified', 'rejected'] }).notNull().default('pending'),
  verifiedBy: varchar("verified_by", { length: 36 }).references(() => users.id, { onDelete: 'set null' }),
  verificationNotes: text("verification_notes"),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const supportSettings = mysqlTable("support_settings", {
  id: varchar("id", { length: 36 }).primaryKey().default(sql`UUID()`),
  tawkLink: text("tawk_link").notNull().default(""),
  whatsappNumber: text("whatsapp_number").notNull().default(""),
  telegramUsername: text("telegram_username").notNull().default(""),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  uid: true,
}).extend({
  uid: z.string().optional(),
});

export const insertCryptoPairSchema = createInsertSchema(cryptoPairs).omit({
  id: true,
  lastUpdated: true,
});

export const insertTradeSchema = createInsertSchema(trades).omit({
  id: true,
  exitPrice: true,
  status: true,
  profit: true,
  closedAt: true,
  createdAt: true,
});

export const updatePlatformSettingSchema = createInsertSchema(platformSettings).pick({
  key: true,
  value: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCryptoPair = z.infer<typeof insertCryptoPairSchema>;
export type CryptoPair = typeof cryptoPairs.$inferSelect;
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type Trade = typeof trades.$inferSelect;
export type PlatformSetting = typeof platformSettings.$inferSelect;
export type Deposit = typeof deposits.$inferSelect;
export type Withdrawal = typeof withdrawals.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type SystemConfig = typeof systemConfig.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type FraudFlag = typeof fraudFlags.$inferSelect;
export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type BulkMessage = typeof bulkMessages.$inferSelect;
export type ReferralCode = typeof referralCodes.$inferSelect;
export type Referral = typeof referrals.$inferSelect;
export type PromotionalCode = typeof promotionalCodes.$inferSelect;
export type PlatformRevenue = typeof platformRevenue.$inferSelect;
export type TransactionSettlement = typeof transactionSettlements.$inferSelect;
export type KycVerification = typeof kycVerifications.$inferSelect;
export type SupportMessage = typeof supportMessages.$inferSelect;
export type BackupRestoreHistory = typeof backupRestoreHistory.$inferSelect;
export type PaymentProof = typeof paymentProofs.$inferSelect;
export type SupportSettings = typeof supportSettings.$inferSelect;
