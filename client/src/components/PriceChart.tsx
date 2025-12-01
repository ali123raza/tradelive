import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp } from "lucide-react";

interface PriceChartProps {
  asset: string;
  currentPrice: number;
  priceChange: number;
}

export default function PriceChart({ asset, currentPrice, priceChange }: PriceChartProps) {
  const isPositive = priceChange >= 0;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold mb-1">{asset}</h3>
          <p className="text-3xl font-bold font-mono">${currentPrice.toLocaleString()}</p>
        </div>
        <Badge variant={isPositive ? "default" : "destructive"}>
          <TrendingUp className="w-3 h-3 mr-1" />
          {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
        </Badge>
      </div>

      <div className="h-48 flex items-end gap-1">
        {Array.from({ length: 50 }, (_, i) => {
          const height = 30 + Math.random() * 70;
          const isGreen = Math.random() > 0.5;
          return (
            <div
              key={i}
              className="flex-1 rounded-sm transition-all"
              style={{
                height: `${height}%`,
                backgroundColor: isGreen ? 'hsl(var(--success))' : 'hsl(var(--destructive))',
                opacity: 0.3 + (i / 50) * 0.7,
              }}
            />
          );
        })}
      </div>

      <div className="flex gap-2 mt-4">
        {['1m', '5m', '15m', '1h', '4h', '1d'].map((timeframe, idx) => (
          <button
            key={timeframe}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              idx === 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover-elevate'
            }`}
            data-testid={`button-timeframe-${timeframe}`}
          >
            {timeframe}
          </button>
        ))}
      </div>
    </Card>
  );
}
