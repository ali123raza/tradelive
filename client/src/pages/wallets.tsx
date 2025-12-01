import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, ArrowDownLeft, RefreshCw } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface User {
  id: string;
  username: string;
  email: string;
  balance: string;
}

export default function Wallets() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ['/api/auth/me'],
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
  };

  const balance = user ? parseFloat(user.balance || '0') : 0;

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-muted-foreground mb-1">USDT Balance</p>
            <h2 className="text-4xl font-bold font-mono" data-testid="text-usdt-balance">
              ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h2>
          </div>
          <Button size="icon" variant="outline" onClick={handleRefresh} data-testid="button-refresh-wallets">
            <RefreshCw className="w-5 h-5" />
          </Button>
        </div>

        <div className="flex gap-3">
          <Button className="flex-1" data-testid="button-deposit-usdt">
            <ArrowDownLeft className="w-4 h-4 mr-2" />
            Deposit
          </Button>
          <Button variant="outline" className="flex-1" data-testid="button-withdraw-usdt">
            <ArrowUpRight className="w-4 h-4 mr-2" />
            Withdraw
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Main Wallet</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Currency</span>
            <span className="font-semibold">USDT</span>
          </div>
          <div className="flex items-center justify-between pb-3 border-b">
            <span className="text-muted-foreground">Available Balance</span>
            <span className="font-mono font-semibold text-lg">${balance.toFixed(2)}</span>
          </div>
          <p className="text-xs text-muted-foreground">This is your main trading wallet. All trade amounts are deducted from and credited to this USDT wallet.</p>
        </div>
      </Card>
    </div>
  );
}
