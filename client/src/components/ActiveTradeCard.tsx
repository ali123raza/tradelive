import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowUp, ArrowDown, Clock } from "lucide-react";

interface ActiveTradeCardProps {
  id: string;
  asset: string;
  direction: 'up' | 'down';
  amount: number;
  entryPrice: number;
  currentPrice: number;
  timeRemaining: number;
  payout: number;
}

export default function ActiveTradeCard({
  id,
  asset,
  direction,
  amount,
  entryPrice,
  currentPrice,
  timeRemaining: initialTime,
  payout,
}: ActiveTradeCardProps) {
  const [timeRemaining, setTimeRemaining] = useState(initialTime);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  const priceDiff = currentPrice - entryPrice;
  const isWinning = (direction === 'up' && priceDiff > 0) || (direction === 'down' && priceDiff < 0);
  const potentialProfit = isWinning ? amount * payout : -amount;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="p-4" data-testid={`card-active-trade-${id}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            direction === 'up' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
          }`}>
            {direction === 'up' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
          </div>
          <div>
            <p className="font-semibold">{asset}</p>
            <p className="text-xs text-muted-foreground">${amount.toFixed(2)}</p>
          </div>
        </div>
        <Badge variant={isWinning ? "default" : "destructive"} className="text-xs">
          {isWinning ? 'Winning' : 'Losing'}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
        <div>
          <p className="text-muted-foreground text-xs">Entry</p>
          <p className="font-mono font-semibold" data-testid={`text-entry-${id}`}>${entryPrice.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Current</p>
          <p className="font-mono font-semibold" data-testid={`text-current-${id}`}>${currentPrice.toFixed(2)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <span className="font-mono font-bold text-lg" data-testid={`text-timer-${id}`}>
            {formatTime(timeRemaining)}
          </span>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Potential P/L</p>
          <p className={`font-semibold ${isWinning ? 'text-success' : 'text-destructive'}`} data-testid={`text-profit-${id}`}>
            {potentialProfit >= 0 ? '+' : ''}{potentialProfit.toFixed(2)}
          </p>
        </div>
      </div>
    </Card>
  );
}
