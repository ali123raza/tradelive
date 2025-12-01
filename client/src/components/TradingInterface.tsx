import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUp, ArrowDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TradingInterfaceProps {
  currentPrice: number;
  asset: string;
  priceChange: number;
  onTrade?: (direction: 'up' | 'down', amount: number, duration: number) => void;
}

const PRESET_AMOUNTS = [10, 25, 50, 100];
const DURATIONS = [
  { label: '60s', value: 60 },
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
  { label: '1h', value: 3600 },
];

export default function TradingInterface({ currentPrice, asset, priceChange, onTrade }: TradingInterfaceProps) {
  const [amount, setAmount] = useState(25);
  const [duration, setDuration] = useState(60);
  const isPositive = priceChange >= 0;

  const handleTrade = (direction: 'up' | 'down') => {
    console.log(`Trade ${direction}: $${amount} for ${duration}s on ${asset}`);
    onTrade?.(direction, amount, duration);
  };

  return (
    <Card className="p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-2xl font-bold">{asset}</h3>
          <Badge variant={isPositive ? "default" : "destructive"} className="text-xs">
            {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
          </Badge>
        </div>
        <p className="text-3xl font-bold font-mono" data-testid="text-current-price">
          ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>

      <div className="mb-6">
        <label className="text-sm font-medium mb-3 block">Amount</label>
        <div className="flex gap-2 mb-3">
          {PRESET_AMOUNTS.map((preset) => (
            <Button
              key={preset}
              variant={amount === preset ? "default" : "outline"}
              size="sm"
              onClick={() => setAmount(preset)}
              data-testid={`button-amount-${preset}`}
              className="flex-1"
            >
              ${preset}
            </Button>
          ))}
        </div>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full h-12 px-4 rounded-lg border border-input bg-background text-foreground font-mono text-lg"
          data-testid="input-custom-amount"
        />
      </div>

      <div className="mb-6">
        <label className="text-sm font-medium mb-3 block">Duration</label>
        <div className="grid grid-cols-4 gap-2">
          {DURATIONS.map((dur) => (
            <Button
              key={dur.value}
              variant={duration === dur.value ? "default" : "outline"}
              size="sm"
              onClick={() => setDuration(dur.value)}
              data-testid={`button-duration-${dur.label}`}
            >
              {dur.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          size="lg"
          className="h-14 bg-success hover:bg-success/90 text-success-foreground"
          onClick={() => handleTrade('up')}
          data-testid="button-trade-up"
        >
          <ArrowUp className="w-5 h-5 mr-2" />
          UP
        </Button>
        <Button
          size="lg"
          variant="destructive"
          className="h-14"
          onClick={() => handleTrade('down')}
          data-testid="button-trade-down"
        >
          <ArrowDown className="w-5 h-5 mr-2" />
          DOWN
        </Button>
      </div>

      <p className="text-xs text-center text-muted-foreground mt-4">
        Potential profit: <span className="font-semibold text-foreground">${(amount * 0.85).toFixed(2)}</span> (85% payout)
      </p>
    </Card>
  );
}
