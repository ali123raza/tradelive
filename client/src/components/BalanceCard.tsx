import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Plus, Minus } from "lucide-react";
import { useLocation } from "wouter";

interface BalanceCardProps {
  balance: number;
  profitLoss: number;
  profitLossPercentage: number;
}

export default function BalanceCard({ balance, profitLoss, profitLossPercentage }: BalanceCardProps) {
  const isProfit = profitLoss >= 0;
  const [, setLocation] = useLocation();

  const handleDeposit = () => {
    setLocation('/deposit-withdraw?tab=deposit');
  };

  const handleWithdraw = () => {
    setLocation('/deposit-withdraw?tab=withdraw');
  };

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">Total Balance</p>
          <h2 className="text-4xl font-bold font-mono" data-testid="text-balance">
            ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h2>
        </div>
      </div>
      
      <div className="flex items-center gap-2 mb-6">
        {isProfit ? (
          <TrendingUp className="w-4 h-4 text-success" />
        ) : (
          <TrendingDown className="w-4 h-4 text-destructive" />
        )}
        <span className={`text-sm font-semibold ${isProfit ? 'text-success' : 'text-destructive'}`} data-testid="text-profit-loss">
          {isProfit ? '+' : ''}{profitLoss.toFixed(2)} ({isProfit ? '+' : ''}{profitLossPercentage.toFixed(2)}%)
        </span>
        <span className="text-xs text-muted-foreground">Today</span>
      </div>

      <div className="flex gap-3">
        <Button className="flex-1" onClick={handleDeposit} data-testid="button-deposit">
          <Plus className="w-4 h-4 mr-2" />
          Deposit
        </Button>
        <Button variant="outline" className="flex-1" onClick={handleWithdraw} data-testid="button-withdraw">
          <Minus className="w-4 h-4 mr-2" />
          Withdraw
        </Button>
      </div>
    </Card>
  );
}
