import { Card } from "@/components/ui/card";
import { SiBitcoin, SiEthereum } from "react-icons/si";

interface WalletCardProps {
  symbol: string;
  name: string;
  balance: number;
  usdValue: number;
  priceChange: number;
}

export default function WalletCard({ symbol, name, balance, usdValue, priceChange }: WalletCardProps) {
  const isPositive = priceChange >= 0;

  const getIcon = () => {
    switch (symbol) {
      case 'BTC':
        return <SiBitcoin className="w-8 h-8 text-primary" />;
      case 'ETH':
        return <SiEthereum className="w-8 h-8 text-primary" />;
      default:
        return <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">{symbol.slice(0, 2)}</div>;
    }
  };

  return (
    <Card className="p-4 hover-elevate cursor-pointer" data-testid={`card-wallet-${symbol.toLowerCase()}`}>
      <div className="flex items-start justify-between mb-3">
        {getIcon()}
        <span className={`text-xs font-medium ${isPositive ? 'text-success' : 'text-destructive'}`}>
          {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
        </span>
      </div>
      
      <div className="space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-foreground">{symbol}</span>
          <span className="text-xs text-muted-foreground">{name}</span>
        </div>
        <p className="text-lg font-bold font-mono" data-testid={`text-balance-${symbol.toLowerCase()}`}>
          {balance.toFixed(6)}
        </p>
        <p className="text-sm text-muted-foreground" data-testid={`text-usd-${symbol.toLowerCase()}`}>
          ${usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
      </div>
    </Card>
  );
}
