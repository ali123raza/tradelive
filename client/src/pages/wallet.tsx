import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export default function Wallet() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('crypto_wallet');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDeposit = async () => {
    if (!amount) {
      toast({ title: 'Error', description: 'Please enter amount', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ amount: parseFloat(amount), method }),
      });
      if (res.ok) {
        toast({ title: 'Success', description: 'Deposit request submitted for approval' });
        setAmount('');
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to submit deposit', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!amount || !destination) {
      toast({ title: 'Error', description: 'Please fill all fields', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ amount: parseFloat(amount), method, destination }),
      });
      if (res.ok) {
        toast({ title: 'Success', description: 'Withdrawal request submitted' });
        setAmount('');
        setDestination('');
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to submit withdrawal', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Wallet</h1>
        <p className="text-sm text-muted-foreground">Manage your funds</p>
      </div>

      <Card className="p-6">
        <div className="text-center mb-6">
          <p className="text-muted-foreground mb-2">Current Balance</p>
          <p className="text-4xl font-bold text-primary">${parseFloat(user?.balance || '0').toFixed(2)}</p>
          <p className="text-xs text-muted-foreground mt-1">USDT</p>
        </div>
      </Card>

      <div className="flex gap-2">
        <Button variant={tab === 'deposit' ? 'default' : 'outline'} onClick={() => setTab('deposit')} className="flex-1">
          <ArrowDown className="w-4 h-4 mr-2" /> Deposit
        </Button>
        <Button variant={tab === 'withdraw' ? 'default' : 'outline'} onClick={() => setTab('withdraw')} className="flex-1">
          <ArrowUp className="w-4 h-4 mr-2" /> Withdraw
        </Button>
      </div>

      {tab === 'deposit' && (
        <Card className="p-6 space-y-4">
          <h3 className="font-semibold">Request Deposit</h3>
          <div>
            <label className="text-sm font-medium block mb-2">Amount (USDT)</label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full border rounded p-2">
              <option value="crypto_wallet">Crypto Wallet</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
              <option value="manual">Manual Request</option>
            </select>
          </div>
          <Button onClick={handleDeposit} disabled={loading} className="w-full">
            {loading ? 'Processing...' : 'Request Deposit'}
          </Button>
        </Card>
      )}

      {tab === 'withdraw' && (
        <Card className="p-6 space-y-4">
          <h3 className="font-semibold">Request Withdrawal</h3>
          <div>
            <label className="text-sm font-medium block mb-2">Amount (USDT)</label>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Method</label>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full border rounded p-2">
              <option value="crypto_wallet">Crypto Wallet</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Destination Address</label>
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Wallet address or account" />
          </div>
          <Button onClick={handleWithdraw} disabled={loading} className="w-full">
            {loading ? 'Processing...' : 'Request Withdrawal'}
          </Button>
        </Card>
      )}
    </div>
  );
}
