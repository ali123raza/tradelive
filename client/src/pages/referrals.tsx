import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Copy, Share2, TrendingUp, Network } from 'lucide-react';
import { useLocation } from 'wouter';

interface ReferralData {
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  totalEarnings: number;
  pendingEarnings: number;
  referrals: Array<{ username: string; email: string; joinedAt: string; status: string }>;
}

export default function Referrals() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [referralData, setReferralData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchReferralData();
  }, []);

  const fetchReferralData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/user/referrals', { credentials: 'include' });
      if (res.ok) {
        setReferralData(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch referral data:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: 'Referral link copied to clipboard',
    });
  };

  if (loading || !referralData) {
    return <div className="text-center p-8">Loading referral data...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
            <TrendingUp className="w-6 h-6" />
            Referral Program
          </h1>
          <p className="text-sm text-muted-foreground">Earn commissions by referring friends</p>
        </div>
        <Button 
          onClick={() => setLocation('/referral-tree')}
          variant="outline"
          size="sm"
          data-testid="button-view-tree"
          className="flex items-center gap-2"
        >
          <Network className="w-4 h-4" />
          View Network
        </Button>
      </div>

      {/* Referral Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Referral Code</p>
          <p className="text-lg font-bold font-mono break-all">{referralData.referralCode}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Referrals</p>
          <p className="text-xl font-bold">{referralData.totalReferrals}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Earnings</p>
          <p className="text-xl font-bold text-green-600">${referralData.totalEarnings}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Pending</p>
          <p className="text-xl font-bold text-yellow-600">${referralData.pendingEarnings}</p>
        </Card>
      </div>

      {/* Referral Link */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Share Your Referral Link</h2>
        <div className="flex gap-2">
          <div className="flex-1 p-3 bg-muted rounded-lg font-mono text-sm break-all">
            {referralData.referralLink}
          </div>
          <Button
            onClick={() => copyToClipboard(referralData.referralLink)}
            size="icon"
            data-testid="button-copy-referral"
          >
            <Copy className="w-4 h-4" />
          </Button>
          <Button
            onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent('Join TradeLive via my referral: ' + referralData.referralLink)}`)}
            size="icon"
            variant="outline"
          >
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </Card>

      {/* Referrals List */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Your Referrals ({referralData.referrals.length})</h2>
        <div className="space-y-3">
          {referralData.referrals.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No referrals yet. Share your link to get started!</p>
          ) : (
            referralData.referrals.map((ref, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{ref.username}</p>
                  <p className="text-xs text-muted-foreground">{ref.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">{ref.joinedAt}</p>
                  <Badge variant="outline">{ref.status}</Badge>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Info */}
      <div className="p-4 bg-muted rounded-lg space-y-2">
        <p className="text-sm font-medium">How it works:</p>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• Share your referral link with friends</li>
          <li>• They use your link to signup and get a welcome bonus</li>
          <li>• You earn commission on their trading activity</li>
          <li>• Earnings are automatically credited to your USDT wallet</li>
        </ul>
      </div>
    </div>
  );
}
