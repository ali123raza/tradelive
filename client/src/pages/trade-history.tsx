import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle } from "lucide-react";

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

export default function TradeHistory() {
  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ["/api/trades/history"],
    queryFn: async () => {
      const res = await fetch("/api/trades/history", { credentials: 'include' });
      if (!res.ok) throw new Error("Failed to fetch trades");
      return res.json();
    },
    refetchInterval: 1000, // Refetch every 1 second to see status updates
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Trade History</h1>
        <p className="text-muted-foreground">View your past trades and performance</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Trades ({trades.length})</CardTitle>
          <CardDescription>Complete record of all your trades</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading trades...</div>
          ) : trades.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No trades yet</div>
          ) : (
            <div className="space-y-3">
              {trades.map((trade) => (
                <div
                  key={trade.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                  data-testid={`card-trade-${trade.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="font-semibold">{trade.asset}</p>
                        <p className="text-sm text-muted-foreground">
                          {trade.direction.toUpperCase()} • ${parseFloat(trade.amount).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(trade.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <p className={`font-semibold ${trade.status === 'won' ? 'text-green-600' : trade.status === 'lost' ? 'text-red-600' : 'text-muted-foreground'}`}>
                        {trade.status === 'won' 
                          ? `+$${parseFloat(trade.profit || '0').toFixed(2)}`
                          : trade.status === 'lost'
                          ? `-$${parseFloat(trade.amount).toFixed(2)}`
                          : '-'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Entry: ${parseFloat(trade.entryPrice).toFixed(2)}
                      </p>
                    </div>

                    {trade.status === 'won' && (
                      <Badge className="bg-green-600" data-testid={`badge-status-${trade.id}`}>
                        <CheckCircle className="w-3 h-3 mr-1" /> Won
                      </Badge>
                    )}
                    {trade.status === 'lost' && (
                      <Badge variant="destructive" data-testid={`badge-status-${trade.id}`}>
                        <XCircle className="w-3 h-3 mr-1" /> Lost
                      </Badge>
                    )}
                    {trade.status === 'pending' && (
                      <Badge variant="outline" data-testid={`badge-status-${trade.id}`}>
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
