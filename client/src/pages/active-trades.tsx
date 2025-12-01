import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/lib/websocket";
import ActiveTradeCard from "@/components/ActiveTradeCard";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, TrendingUp, TrendingDown } from "lucide-react";

interface Trade {
  id: string;
  asset: string;
  direction: 'up' | 'down';
  amount: string;
  entryPrice: string;
  exitPrice?: string;
  status: 'active' | 'won' | 'lost';
  expiresAt: string;
  profitLoss?: string;
}

export default function ActiveTrades() {
  const { prices } = useWebSocket();

  const { data: activeTrades = [] } = useQuery<Trade[]>({
    queryKey: ['/api/trades/active'],
    refetchInterval: 1000,
  });

  const { data: tradeHistory = [] } = useQuery<Trade[]>({
    queryKey: ['/api/trades/history'],
    refetchInterval: 5000,
  });

  // Re-compute activeTrades whenever prices change to ensure UI updates
  const computedActiveTrades = activeTrades.filter(t => t.status === 'active').map(trade => {
    const currentPrice = prices[trade.asset] || parseFloat(trade.entryPrice);
    return {
      id: trade.id,
      asset: trade.asset,
      direction: trade.direction as 'up' | 'down',
      amount: parseFloat(trade.amount),
      entryPrice: parseFloat(trade.entryPrice),
      currentPrice,
      timeRemaining: Math.max(0, Math.round((new Date(trade.expiresAt).getTime() - Date.now()) / 1000)),
      payout: 0.85,
    };
  });

  const completedTrades = tradeHistory.filter(t => t.status === 'won' || t.status === 'lost').slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
          <Activity className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Active Trades</h1>
          <p className="text-sm text-muted-foreground">{computedActiveTrades.length} positions open</p>
        </div>
      </div>

      {computedActiveTrades.length === 0 ? (
        <Card className="p-12 text-center">
          <Activity className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="text-lg font-semibold mb-2">No Active Trades</h3>
          <p className="text-sm text-muted-foreground">
            Start trading to see your active positions here
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {computedActiveTrades.map((trade) => (
            <ActiveTradeCard key={trade.id} {...trade} />
          ))}
        </div>
      )}

      {completedTrades.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-bold">Trade History</h2>
          <div className="space-y-2">
            {completedTrades.map((trade) => (
              <Card key={trade.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    trade.status === 'won' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
                  }`}>
                    {trade.status === 'won' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{trade.asset}</p>
                    <p className="text-xs text-muted-foreground">${parseFloat(trade.amount).toFixed(2)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Entry</p>
                    <p className="font-mono text-sm">${parseFloat(trade.entryPrice).toFixed(2)}</p>
                  </div>
                  <Badge variant={trade.status === 'won' ? 'default' : 'destructive'} className="text-xs">
                    {trade.status === 'won' ? 'WON' : 'LOST'}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
