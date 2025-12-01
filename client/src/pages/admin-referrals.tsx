import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface UserReferralStat {
  id: string;
  username: string;
  email: string;
  totalReferrals: number;
  totalCommission: number;
  commissionsPaid: number;
  pendingCommission: number;
}

interface PendingReferral {
  id: string;
  referrerId: string;
  referredUserId: string;
  commission: number;
  status: string;
  createdAt: string;
  referrerUsername: string;
  referredUsername: string;
}

export default function AdminReferrals() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    commissionPercent: "10",
  });

  const { data: referralStats = [], isLoading: isLoadingStats } = useQuery<UserReferralStat[]>({
    queryKey: ['/api/admin/referral-stats'],
  });

  const { data: pendingReferrals = [], isLoading: isLoadingPending, refetch: refetchPending } = useQuery<PendingReferral[]>({
    queryKey: ['/api/admin/pending-referrals'],
  });

  // Load current commission percentage on mount
  const { data: currentConfig } = useQuery({
    queryKey: ['/api/admin/referral-config'],
    queryFn: async () => {
      const res = await fetch('/api/admin/referral-config', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch config');
      return res.json();
    },
  });

  // Update form when config loads
  if (currentConfig?.commissionPercent !== undefined && formData.commissionPercent === "10") {
    setFormData({ commissionPercent: currentConfig.commissionPercent.toString() });
  }

  const approveMutation = useMutation({
    mutationFn: async ({ id, commission }: { id: string; commission: string }) => {
      return await apiRequest('POST', `/api/admin/approve-referral/${id}`, { commission });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Referral approved" });
      refetchPending();
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await fetch("/api/admin/referral-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          commissionPercent: parseFloat(formData.commissionPercent),
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Failed to update referral settings");
      
      toast({
        title: "Success",
        description: `Commission percentage updated to ${formData.commissionPercent}%`,
      });
      
      // Refetch the config to ensure UI is in sync
      queryClient.invalidateQueries({ queryKey: ['/api/admin/referral-config'] });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminLayoutWrapper>
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold mb-2">Referral Management</h1>
          <p className="text-sm text-muted-foreground">Manage referral settings and view user commissions</p>
        </div>

        {/* Settings Form */}
        <Card className="max-w-2xl">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Commission Percentage */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Referral Commission Percentage (%)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-lg">%</span>
                  <Input
                    type="number"
                    name="commissionPercent"
                    value={formData.commissionPercent}
                    onChange={handleInputChange}
                    step="1"
                    min="0"
                    max="100"
                    placeholder="10"
                    className="flex-1"
                    data-testid="input-commission-percent"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">Commission paid to referrer on each deposit (e.g., 10% of deposit amount)</p>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 py-6 text-base font-semibold"
                disabled={isLoading}
                data-testid="button-update-referral"
              >
                {isLoading ? "Updating..." : "Update Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Users Referral Commission Table */}
        <Card>
          <CardContent className="pt-6">
            <div className="mb-4">
              <h2 className="text-xl font-semibold mb-2">Users Referral Commissions</h2>
              <p className="text-sm text-muted-foreground">Total users earning referral commissions: {referralStats.length}</p>
            </div>

            {isLoadingStats ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">Loading referral data...</p>
              </div>
            ) : referralStats.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground">No users with referral commissions yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-left">Username</TableHead>
                      <TableHead className="text-left">Email</TableHead>
                      <TableHead className="text-right">Total Referrals</TableHead>
                      <TableHead className="text-right">Total Commission</TableHead>
                      <TableHead className="text-right">Paid Referrals</TableHead>
                      <TableHead className="text-right">Pending Referrals</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {referralStats.map((stat) => (
                      <TableRow key={stat.id} data-testid={`row-user-${stat.id}`}>
                        <TableCell className="font-medium" data-testid={`text-username-${stat.id}`}>
                          {stat.username}
                        </TableCell>
                        <TableCell data-testid={`text-email-${stat.id}`}>
                          {stat.email}
                        </TableCell>
                        <TableCell className="text-right" data-testid={`text-referrals-${stat.id}`}>
                          {stat.totalReferrals}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-green-600 dark:text-green-400" data-testid={`text-commission-${stat.id}`}>
                          ${typeof stat.totalCommission === 'number' ? stat.totalCommission.toFixed(2) : parseFloat(stat.totalCommission as any).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right" data-testid={`text-paid-${stat.id}`}>
                          {stat.commissionsPaid || 0}
                        </TableCell>
                        <TableCell className="text-right text-orange-600 dark:text-orange-400" data-testid={`text-pending-${stat.id}`}>
                          {stat.pendingCommission || 0}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Referrals */}
        <Card>
          <CardContent className="pt-6">
            <div className="mb-4">
              <h2 className="text-xl font-semibold mb-2">Pending Referral Approvals</h2>
              <p className="text-sm text-muted-foreground">Total pending: {pendingReferrals.length}</p>
            </div>

            {isLoadingPending ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : pendingReferrals.length === 0 ? (
              <p className="text-muted-foreground">No pending referrals</p>
            ) : (
              <div className="space-y-2">
                {pendingReferrals.map((ref) => (
                  <div key={ref.id} className="flex items-center justify-between p-3 border rounded-md" data-testid={`row-pending-${ref.id}`}>
                    <div className="flex-1">
                      <p className="font-medium">{ref.referrerUsername} → {ref.referredUsername}</p>
                      <p className="text-sm text-muted-foreground">Date: {new Date(ref.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        placeholder="Commission"
                        step="0.01"
                        defaultValue={(ref.commission || 0).toString()}
                        className="w-24"
                        id={`commission-${ref.id}`}
                        data-testid={`input-commission-${ref.id}`}
                      />
                      <Button
                        onClick={() => {
                          const el = document.getElementById(`commission-${ref.id}`) as HTMLInputElement;
                          approveMutation.mutate({ id: ref.id, commission: el?.value || '0' });
                        }}
                        size="sm"
                        data-testid={`button-approve-${ref.id}`}
                      >
                        Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
