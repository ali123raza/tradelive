import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import BalanceCard from "@/components/BalanceCard";
import StatsCard from "@/components/StatsCard";
import CreditScoreCircle from "@/components/CreditScoreCircle";
import { Activity, TrendingUp, Target, Trophy } from "lucide-react";

interface Trade {
  id: string;
  userId: string;
  asset: string;
  direction: string;
  amount: string;
  entryPrice: string;
  exitPrice?: string;
  profit?: string;
  status: 'pending' | 'won' | 'lost';
  createdAt: string;
  expiresAt: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const balance = parseFloat(user?.balance || '0');

  const { data: tradeHistory = [] } = useQuery<Trade[]>({
    queryKey: ["/api/trades/history"],
    queryFn: async () => {
      const res = await fetch("/api/trades/history", { credentials: 'include' });
      if (!res.ok) throw new Error("Failed to fetch trades");
      return res.json();
    },
  });

  // Calculate statistics
  const totalTrades = tradeHistory.length;
  const wonTrades = tradeHistory.filter(t => t.status === 'won').length;
  const winRate = totalTrades > 0 ? ((wonTrades / totalTrades) * 100).toFixed(1) : '0';
  
  // Calculate profit today
  const today = new Date().toDateString();
  const todayTrades = tradeHistory.filter(t => new Date(t.createdAt).toDateString() === today);
  const profitToday = todayTrades.reduce((sum, t) => sum + parseFloat(t.profit || '0'), 0);
  const profitTodayPercentage = totalTrades > 0 ? ((profitToday / parseFloat(user?.balance || '1000')) * 100).toFixed(2) : '0';
  
  // Accuracy = win rate
  const accuracy = winRate;
  
  // Recent trades (last 5)
  const recentTrades = tradeHistory.slice(0, 5);

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Balance Card */}
      <div>
        <BalanceCard balance={balance} profitLoss={profitToday} profitLossPercentage={parseFloat(profitTodayPercentage)} />
      </div>
      {/* Statistics Grid - Responsive */}
      <div>
        <h2 className="text-xl font-semibold mb-4 md:mb-6">Statistics</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <StatsCard label="Total Trades" value={totalTrades.toString()} icon={Activity} />
          <StatsCard label="Win Rate" value={`${winRate}%`} icon={Trophy} />
          <StatsCard label="Profit Today" value={`$${profitToday.toFixed(2)}`} icon={TrendingUp} trend={profitToday} />
          <StatsCard label="Accuracy" value={`${accuracy}%`} icon={Target} />
        </div>
      </div>
      {/* Credit Score */}
      <div>
        <h2 className="text-xl font-semibold mb-4 md:mb-6">Credit Score</h2>
        <div className="flex justify-center">
          <CreditScoreCircle score={user?.creditScore || 50} />
        </div>
      </div>
      {/* Recent Trades Section */}
      <div>
        <div className="flex items-center justify-between mb-4 md:mb-6">
          <h2 className="text-xl font-semibold">Recent Trades</h2>
          <a href="/trade-history" className="text-sm text-primary hover:text-primary/80 transition-colors">View All</a>
        </div>
        
        {recentTrades.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium">Asset</th>
                  <th className="text-left py-3 px-4 font-medium">Direction</th>
                  <th className="text-right py-3 px-4 font-medium">Amount</th>
                  <th className="text-right py-3 px-4 font-medium">Entry</th>
                  <th className="text-right py-3 px-4 font-medium">Profit/Loss</th>
                  <th className="text-center py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentTrades.map((trade) => (
                  <tr key={trade.id} className="border-b border-border hover:bg-card/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-foreground">{trade.asset}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        trade.direction === 'up' 
                          ? 'bg-success/10 text-success' 
                          : 'bg-destructive/10 text-destructive'
                      }`}>
                        {trade.direction === 'up' ? '📈 UP' : '📉 DOWN'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-muted-foreground">${trade.amount}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">${trade.entryPrice}</td>
                    <td className={`py-3 px-4 text-right font-medium ${
                      parseFloat(trade.profit || '0') >= 0 ? 'text-success' : 'text-destructive'
                    }`}>
                      {parseFloat(trade.profit || '0') >= 0 ? '+' : ''}{parseFloat(trade.profit || '0').toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        trade.status === 'won' 
                          ? 'bg-success/10 text-success' 
                          : trade.status === 'lost'
                          ? 'bg-destructive/10 text-destructive'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {trade.status.charAt(0).toUpperCase() + trade.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 bg-card/50 rounded-lg border border-border">
            <p className="text-muted-foreground">No trades yet. Start trading to see your history here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
