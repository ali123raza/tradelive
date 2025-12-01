import { Badge } from "@/components/ui/badge";
import { ArrowUp, ArrowDown } from "lucide-react";

interface TradeHistoryItemProps {
  asset: string;
  direction: 'up' | 'down';
  amount: number;
  outcome: 'win' | 'loss';
  profit: number;
  timestamp: string;
}

export default function TradeHistoryItem({
  asset,
  direction,
  amount,
  outcome,
  profit,
  timestamp,
}: TradeHistoryItemProps) {
  return (
    <div className="flex items-center justify-between p-4 border-l-4 hover-elevate rounded-lg" 
      style={{ borderLeftColor: outcome === 'win' ? 'hsl(var(--success))' : 'hsl(var(--destructive))' }}
      data-testid={`item-trade-${timestamp}`}
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          direction === 'up' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
        }`}>
          {direction === 'up' ? <ArrowUp className="w-5 h-5" /> : <ArrowDown className="w-5 h-5" />}
        </div>
        <div>
          <p className="font-semibold">{asset}</p>
          <p className="text-xs text-muted-foreground">{timestamp}</p>
        </div>
      </div>

      <div className="text-right">
        <Badge variant={outcome === 'win' ? "default" : "destructive"} className="mb-1">
          {outcome === 'win' ? 'Won' : 'Lost'}
        </Badge>
        <p className={`font-semibold ${outcome === 'win' ? 'text-success' : 'text-destructive'}`}>
          {profit >= 0 ? '+' : ''}${profit.toFixed(2)}
        </p>
        <p className="text-xs text-muted-foreground">${amount.toFixed(2)} stake</p>
      </div>
    </div>
  );
}
