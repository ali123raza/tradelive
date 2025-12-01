import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Gift } from "lucide-react";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

export default function AdminFinancial() {
  const { data: referralStats = [] } = useQuery<any[]>({
    queryKey: ["/api/admin/referral-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/referral-stats");
      if (!res.ok) throw new Error("Failed to fetch referral stats");
      return res.json();
    },
  });

  const totalReferrals = referralStats.reduce((sum: number, s: any) => sum + (s.totalReferrals || 0), 0);
  const totalReferralCommissions = referralStats.reduce((sum: number, s: any) => sum + parseFloat(s.totalCommission || 0), 0);

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Referral Analytics</h1>
          <p className="text-muted-foreground">Track referral signups, commissions, and top affiliates</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Referral Signups</p>
                  <p className="text-2xl font-bold mt-1">{totalReferrals}</p>
                </div>
                <Gift className="h-8 w-8 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Referral Commissions</p>
                  <p className="text-2xl font-bold mt-1">${totalReferralCommissions.toFixed(2)}</p>
                </div>
                <Gift className="h-8 w-8 text-green-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Referral Codes</p>
                  <p className="text-2xl font-bold mt-1">{referralStats.length}</p>
                </div>
                <Gift className="h-8 w-8 text-purple-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Top Affiliates</CardTitle>
            <CardDescription>Top performing referral partners by commission</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {referralStats.length > 0 ? (
              <div className="space-y-2">
                {referralStats.slice(0, 10).map((stat: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`row-affiliate-${i}`}>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{stat.username}</p>
                      <p className="text-xs text-muted-foreground">{stat.totalReferrals} referrals</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-green-600">${stat.totalCommission}</p>
                      <Badge variant="outline" className="text-xs mt-1">{stat.commissionsPaid} paid</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">No referral data yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
