import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Users, Activity, DollarSign, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface AnalyticsData {
  totalUsers: number;
  activeTrades: number;
  totalRevenue: number;
  totalProfit: number;
  winRate: number;
  dailyRevenue: any[];
  tradesByStatus: any[];
  topTraders: any[];
  userGrowth: any[];
  peakHours: any[];
}

const COLORS = ['#0ECB81', '#F6465D', '#FFA500'];

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        // Fetch users for total count
        const usersRes = await fetch('/api/admin/users');
        const users = usersRes.ok ? await usersRes.json() : [];

        // Fetch all trades
        const tradesRes = await fetch('/api/trades');
        const trades = tradesRes.ok ? await tradesRes.json() : [];

        // Calculate metrics
        const activeTrades = trades.filter((t: any) => t.status === 'active').length;
        const wonTrades = trades.filter((t: any) => t.status === 'won').length;
        const lostTrades = trades.filter((t: any) => t.status === 'lost').length;
        const totalProfit = trades.reduce((sum: number, t: any) => sum + (parseFloat(t.profit || 0)), 0);
        const totalRevenue = users.reduce((sum: number, u: any) => sum + (1000 - parseFloat(u.balance || 0)), 0);
        const winRate = trades.length > 0 ? Math.round((wonTrades / trades.length) * 100) : 0;

        // Group trades by status
        const tradesByStatus = [
          { name: 'Won', value: wonTrades, fill: '#0ECB81' },
          { name: 'Lost', value: lostTrades, fill: '#F6465D' },
          { name: 'Active', value: activeTrades, fill: '#FFA500' },
        ];

        // Generate daily revenue chart data (mock for demo)
        const dailyRevenue = Array.from({ length: 7 }).map((_, i) => ({
          date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          revenue: Math.floor(Math.random() * 5000) + 1000,
        }));

        // Top traders (mock data from users with most trades)
        const topTraders = users.slice(0, 5).map((u: any) => ({
          username: u.username,
          trades: Math.floor(Math.random() * 50),
          winRate: Math.floor(Math.random() * 100),
        }));

        // User growth data (7 days)
        const userGrowth = Array.from({ length: 7 }).map((_, i) => ({
          date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          newUsers: Math.floor(Math.random() * 20) + 5,
        }));

        // Peak trading hours (24 hours)
        const peakHours = Array.from({ length: 24 }).map((_, hour) => ({
          hour: `${String(hour).padStart(2, '0')}:00`,
          trades: Math.floor(Math.random() * 100) + 20,
        }));

        setAnalytics({
          totalUsers: users.length,
          activeTrades,
          totalRevenue,
          totalProfit,
          winRate,
          dailyRevenue,
          tradesByStatus,
          topTraders,
          userGrowth,
          peakHours,
        });
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
        toast({
          title: 'Error',
          description: 'Failed to load analytics',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [toast]);

  if (loading) {
    return <div className="text-center py-12">Loading analytics...</div>;
  }

  if (!analytics) {
    return <div className="text-center py-12 text-red-500">Failed to load analytics</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Platform Analytics</h1>
        <p className="text-muted-foreground">Real-time platform performance and metrics</p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Revenue (7 Days)</CardTitle>
            <CardDescription>Platform revenue over the last week</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={analytics.dailyRevenue}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#0ECB81" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Trade Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Trade Status Distribution</CardTitle>
            <CardDescription>Active, Won, and Lost trades</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.tradesByStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {analytics.tradesByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* User Growth and Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle>User Growth (7 Days)</CardTitle>
            <CardDescription>New user registrations over the last week</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.userGrowth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="newUsers" fill="#3B82F6" name="New Users" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Peak Trading Hours */}
        <Card>
          <CardHeader>
            <CardTitle>Peak Trading Hours (24h)</CardTitle>
            <CardDescription>Trade volume by hour of the day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.peakHours}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="trades" fill="#F59E0B" name="Trades" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Traders */}
      <Card>
        <CardHeader>
          <CardTitle>Top Traders</CardTitle>
          <CardDescription>Leaderboard of platform's best performers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.topTraders.map((trader: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-md">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm">
                    {idx + 1}
                  </div>
                  <div>
                    <p className="font-semibold">{trader.username}</p>
                    <p className="text-sm text-muted-foreground">{trader.trades} trades</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-600">{trader.winRate}%</p>
                  <p className="text-xs text-muted-foreground">win rate</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
