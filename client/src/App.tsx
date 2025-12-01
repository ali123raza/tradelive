import { useEffect, lazy, Suspense } from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { WebSocketProvider } from "@/lib/websocket";
import { ThemeProvider } from "@/components/theme-provider";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import Footer from "@/components/Footer";

import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import Markets from "@/pages/markets";
import Trading from "@/pages/trading";
import ActiveTrades from "@/pages/active-trades";
import TradeHistory from "@/pages/trade-history";
import Profile from "@/pages/profile";
import Wallet from "@/pages/wallet";
import Referrals from "@/pages/referrals";
const ReferralTree = lazy(() => import("@/pages/referral-tree"));
import Announcements from "@/pages/announcements";
import Notifications from "@/pages/notifications";
import Login from "@/pages/login";
import AdminLogin from "@/pages/admin-login";
import Signup from "@/pages/signup";
import AdminDashboard from "@/pages/admin-dashboard";
import AdminUsers from "@/pages/admin-users";
import AdminDeposits from "@/pages/admin-deposits";
import AdminActivityLogs from "@/pages/admin-activity-logs";
import AdminSystemConfig from "@/pages/admin-system-config";
import AdminConfig from "@/pages/admin-config";
import AdminKYC from "@/pages/admin-kyc";
import AdminReports from "@/pages/admin-reports";
import AdminSystem from "@/pages/admin-system";
import AdminFraud from "@/pages/admin-fraud";
import AdminCommunications from "@/pages/admin-communications";
import AdminFinancial from "@/pages/admin-financial";
import AdminReferrals from "@/pages/admin-referrals";
import AdminAnalytics from "@/pages/admin-analytics";
import AdminTrades from "@/pages/admin-trades";
import AdminSystemManagement from "@/pages/admin-system-management";
import AdminSmtpConfig from "@/pages/admin-smtp-config";
import AdminReferralTreeView from "@/pages/admin-referral-tree";
import AdminDepositMethods from "@/pages/admin-deposit-methods";
import AdminDepositPresets from "@/pages/admin-deposit-presets";
import AdminWithdrawalMethods from "@/pages/admin-withdrawal-methods";
import DepositWithdraw from "@/pages/deposit-withdraw";
import AdminWithdrawals from "@/pages/admin-withdrawals";
import AdminDepositLogs from "@/pages/admin-deposit-logs";
import AdminWithdrawalLogs from "@/pages/admin-withdrawal-logs";
import AdminBackupRestore from "@/pages/admin-backup-restore";
import CustomerSupport from "@/pages/customer-support";
import AdminSupportConfig from "@/pages/admin-support-config";
import AdminSendNotifications from "@/pages/admin-send-notifications";
import NotFound from "@/pages/not-found";

function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
    </>
  );
}

function MainLayout({ children }: { children: React.ReactNode }) {
  const isTrading = typeof window !== 'undefined' && window.location.pathname === '/trading';
  
  return (
    <div className="flex flex-col h-screen">
      <TopBar />
      <main className="flex-1 overflow-hidden pb-20">
        {isTrading ? (
          children
        ) : (
          <div className="max-w-7xl mx-auto p-4 h-full overflow-auto">
            {children}
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  );
}

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode, adminOnly?: boolean }) {
  const { user, loading, refreshUser } = useAuth();

  useEffect(() => {
    // Ensure user is refreshed on mount
    if (!user && !loading) {
      refreshUser();
    }
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-screen bg-slate-900 text-white">Loading...</div>;
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (adminOnly && !user.isAdmin) {
    return <Redirect to="/" />;
  }

  return <>{children}</>;
}

function HomeRoute() {
  const { user, loading, refreshUser } = useAuth();

  useEffect(() => {
    if (!user && !loading) {
      refreshUser();
    }
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-screen bg-slate-900 text-white">Loading...</div>;
  }

  if (!user) {
    return <Landing />;
  }

  return (
    <MainLayout>
      <Dashboard />
    </MainLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login">
        <Login />
      </Route>

      <Route path="/admin/login">
        <AdminLogin />
      </Route>

      <Route path="/signup">
        <Signup />
      </Route>

      <Route path="/">
        <HomeRoute />
      </Route>

      <Route path="/dashboard">
        <ProtectedRoute>
          <MainLayout>
            <Dashboard />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/markets">
        <ProtectedRoute>
          <MainLayout>
            <Markets />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/trading">
        <ProtectedRoute>
          <MainLayout>
            <Trading />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/active-trades">
        <ProtectedRoute>
          <MainLayout>
            <ActiveTrades />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/trade-history">
        <ProtectedRoute>
          <MainLayout>
            <TradeHistory />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/profile">
        <ProtectedRoute>
          <MainLayout>
            <Profile />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/wallet">
        <ProtectedRoute>
          <MainLayout>
            <Wallet />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/referrals">
        <ProtectedRoute>
          <MainLayout>
            <Referrals />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/deposit-withdraw">
        <ProtectedRoute>
          <MainLayout>
            <DepositWithdraw />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/referral-tree">
        <ProtectedRoute>
          <MainLayout>
            <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
              <ReferralTree />
            </Suspense>
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/announcements">
        <ProtectedRoute>
          <MainLayout>
            <Announcements />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/notifications">
        <ProtectedRoute>
          <MainLayout>
            <Notifications />
          </MainLayout>
        </ProtectedRoute>
      </Route>
      
      <Route path="/admin">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminDashboard />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/users">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminUsers />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/users/:userId/referral-tree">
        {(params: any) => (
          <ProtectedRoute adminOnly>
            <AdminLayout>
              <AdminReferralTreeView userId={params.userId} />
            </AdminLayout>
          </ProtectedRoute>
        )}
      </Route>

      <Route path="/admin/settings">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminSystemConfig />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/config">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminConfig />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/referral-settings">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminReferrals />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/kyc">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminKYC />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/reports">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminReports />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/system">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminSystem />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/system-management">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminSystemManagement />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/smtp-config">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminSmtpConfig />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/fraud">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminFraud />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/communications">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminCommunications />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/referral-analytics">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminFinancial />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/deposits">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminDeposits />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/deposit-methods">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminDepositMethods />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/deposit-presets">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminDepositPresets />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/withdrawals">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminWithdrawals />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/withdrawal-methods">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminWithdrawalMethods />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/deposit-logs">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminDepositLogs />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/withdrawal-logs">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminWithdrawalLogs />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/backup-restore">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminBackupRestore />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/activity-logs">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminActivityLogs />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/analytics">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminAnalytics />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/trades">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminTrades />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/support">
        <ProtectedRoute>
          <MainLayout>
            <CustomerSupport />
          </MainLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/support-config">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminSupportConfig />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/admin/send-notifications">
        <ProtectedRoute adminOnly>
          <AdminLayout>
            <AdminSendNotifications />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route>
        <MainLayout>
          <NotFound />
        </MainLayout>
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <WebSocketProvider>
            <TooltipProvider>
              <div className="min-h-screen bg-background">
                <Router />
                <Toaster />
              </div>
            </TooltipProvider>
          </WebSocketProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
