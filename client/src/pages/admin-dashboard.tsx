import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { 
  Users, 
  DollarSign, 
  ArrowUp, 
  ArrowDown, 
  Send,
  AlertTriangle,
} from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}

function StatCard({ label, value, icon }: StatCardProps) {
  return (
    <Card className="p-4 md:p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs md:text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-lg md:text-2xl font-bold break-words">{value}</p>
        </div>
        <div className="text-2xl md:text-4xl text-muted-foreground opacity-20 ml-2 flex-shrink-0">
          {icon}
        </div>
      </div>
    </Card>
  );
}


export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTransactions: 0,
    totalDeposit: 0,
    pendingDeposit: 0,
    totalWithdraw: 0,
    pendingWithdraw: 0,
    totalTransfer: 0,
    todayTransfer: 0,
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  useEffect(() => {
    const fetchData = async () => {
      try {
        let users = [], deposits = [], withdrawals = [], trades = [];
        
        try {
          const usersRes = await fetch('/api/admin/users');
          if (usersRes.ok) users = await usersRes.json();
        } catch (e) {
          console.error('Failed to fetch users:', e);
        }

        try {
          const depositsRes = await fetch('/api/admin/deposits');
          if (depositsRes.ok) deposits = await depositsRes.json();
        } catch (e) {
          console.error('Failed to fetch deposits:', e);
        }

        try {
          const withdrawalsRes = await fetch('/api/admin/withdrawals');
          if (withdrawalsRes.ok) withdrawals = await withdrawalsRes.json();
        } catch (e) {
          console.error('Failed to fetch withdrawals:', e);
        }

        try {
          const tradesRes = await fetch('/api/admin/trades');
          if (tradesRes.ok) trades = await tradesRes.json();
        } catch (e) {
          console.error('Failed to fetch trades:', e);
        }

        const totalDeposit = (deposits as any[])
          .filter((d: any) => d.status === 'completed')
          .reduce((sum: number, d: any) => sum + parseFloat(d.amount || 0), 0);

        const pendingDeposit = (deposits as any[])
          .filter((d: any) => d.status === 'pending')
          .reduce((sum: number, d: any) => sum + parseFloat(d.amount || 0), 0);

        const totalWithdraw = (withdrawals as any[])
          .filter((w: any) => w.status === 'completed')
          .reduce((sum: number, w: any) => sum + parseFloat(w.amount || 0), 0);

        const pendingWithdraw = (withdrawals as any[])
          .filter((w: any) => w.status === 'pending')
          .reduce((sum: number, w: any) => sum + parseFloat(w.amount || 0), 0);

        setStats({
          totalUsers: users.length,
          totalTransactions: trades.length,
          totalDeposit,
          pendingDeposit,
          totalWithdraw,
          pendingWithdraw,
          totalTransfer: 0,
          todayTransfer: 0,
        });
      } catch (error) {
        console.error('Failed to fetch admin data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <AdminLayoutWrapper>
      {/* Header */}
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-xs md:text-sm text-muted-foreground">Platform statistics and overview</p>
      </div>

      {/* Stats Grid - 2 rows x 4 columns */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <StatCard
            label="Total Users"
            value={stats.totalUsers}
            icon={<Users className="h-8 w-8" />}
          />
          <StatCard
            label="Total Transactions"
            value={stats.totalTransactions}
            icon={<DollarSign className="h-8 w-8" />}
          />
          <StatCard
            label="Total Deposit"
            value={`$${stats.totalDeposit.toFixed(2)}`}
            icon={<ArrowDown className="h-8 w-8" />}
          />
          <StatCard
            label="Pending Deposit"
            value={`$${stats.pendingDeposit.toFixed(2)}`}
            icon={<AlertTriangle className="h-8 w-8" />}
          />

          <StatCard
            label="Total Withdraw"
            value={`$${stats.totalWithdraw.toFixed(2)}`}
            icon={<ArrowUp className="h-8 w-8" />}
          />
          <StatCard
            label="Pending Withdraw"
            value={`$${stats.pendingWithdraw.toFixed(2)}`}
            icon={<AlertTriangle className="h-8 w-8" />}
          />
          <StatCard
            label="Total Transfer"
            value={`$${stats.totalTransfer.toFixed(2)}`}
            icon={<Send className="h-8 w-8" />}
          />
          <StatCard
            label="Today Transfer"
            value={`$${stats.todayTransfer.toFixed(2)}`}
            icon={<Send className="h-8 w-8" />}
          />
        </div>
      )}
    </AdminLayoutWrapper>
  );
}
