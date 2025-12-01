import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Clock, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { queryClient } from "@/lib/queryClient";

interface Withdrawal {
  id: string;
  userId: string;
  amount: string;
  currency: string;
  method: string;
  destination: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
  username?: string;
  email?: string;
}

export default function AdminWithdrawals() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');

  const { data: withdrawals = [], refetch, isLoading } = useQuery<Withdrawal[]>({
    queryKey: ["/api/admin/withdrawals"],
    queryFn: async () => {
      const res = await fetch("/api/admin/withdrawals");
      if (!res.ok) throw new Error("Failed to fetch withdrawals");
      return res.json();
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (withdrawalId: string) => {
      const res = await fetch(`/api/admin/withdrawals/${withdrawalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completed" }),
      });
      if (!res.ok) throw new Error("Failed to approve withdrawal");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Withdrawal approved" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to approve withdrawal", variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: async (withdrawalId: string) => {
      const res = await fetch(`/api/admin/withdrawals/${withdrawalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" }),
      });
      if (!res.ok) throw new Error("Failed to reject withdrawal");
      return res.json();
    },
    onSuccess: async () => {
      toast({ title: "Success", description: "Withdrawal rejected" });
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      setTimeout(() => refetch(), 100);
    },
    onError: () => toast({ title: "Error", description: "Failed to reject withdrawal", variant: "destructive" }),
  });

  const filteredWithdrawals = withdrawals.filter(w => statusFilter === 'all' || w.status === statusFilter);
  const pendingCount = withdrawals.filter(w => w.status === 'pending').length;
  const completedCount = withdrawals.filter(w => w.status === 'completed').length;
  const rejectedCount = withdrawals.filter(w => w.status === 'rejected').length;
  const totalAmount = withdrawals.reduce((sum, w) => sum + parseFloat(w.amount || '0'), 0);

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Withdrawal Requests</h1>
          <p className="text-muted-foreground">Manage and approve user withdrawal requests</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold mt-1">{pendingCount}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Approved</p>
                  <p className="text-2xl font-bold mt-1">{completedCount}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Rejected</p>
                  <p className="text-2xl font-bold mt-1">{rejectedCount}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Volume</p>
                  <p className="text-2xl font-bold mt-1">${totalAmount.toFixed(2)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2">
          <Button 
            variant={statusFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('all')}
            data-testid="button-filter-all"
          >
            All
          </Button>
          <Button 
            variant={statusFilter === 'pending' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('pending')}
            data-testid="button-filter-pending"
          >
            Pending
          </Button>
          <Button 
            variant={statusFilter === 'completed' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('completed')}
            data-testid="button-filter-completed"
          >
            Approved
          </Button>
          <Button 
            variant={statusFilter === 'rejected' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('rejected')}
            data-testid="button-filter-rejected"
          >
            Rejected
          </Button>
        </div>

        {/* Withdrawals List */}
        <Card>
          <CardHeader>
            <CardTitle>Withdrawal Requests ({filteredWithdrawals.length})</CardTitle>
            <CardDescription>
              {statusFilter === 'all' ? 'All withdrawals' : `Showing ${statusFilter} withdrawals`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isLoading ? (
                <p className="text-center py-8 text-muted-foreground">Loading withdrawals...</p>
              ) : filteredWithdrawals.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No withdrawal requests</p>
              ) : (
                filteredWithdrawals.map(withdrawal => (
                  <div key={withdrawal.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50" data-testid={`card-withdrawal-${withdrawal.id}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-semibold">${parseFloat(withdrawal.amount).toFixed(2)} {withdrawal.currency}</p>
                          <p className="text-sm text-muted-foreground">{withdrawal.method}</p>
                          <p className="text-xs text-muted-foreground">To: {withdrawal.destination}</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(withdrawal.createdAt).toLocaleString()}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      {withdrawal.status === 'pending' && (
                        <>
                          <Badge variant="outline" data-testid={`badge-status-${withdrawal.id}`}>
                            <Clock className="w-3 h-3 mr-1" /> Pending
                          </Badge>
                          <Button 
                            size="sm" 
                            onClick={() => approveMutation.mutate(withdrawal.id)}
                            disabled={approveMutation.isPending}
                            data-testid={`button-approve-${withdrawal.id}`}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" /> Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive" 
                            onClick={() => rejectMutation.mutate(withdrawal.id)}
                            disabled={rejectMutation.isPending}
                            data-testid={`button-reject-${withdrawal.id}`}
                          >
                            <XCircle className="w-4 h-4 mr-1" /> Reject
                          </Button>
                        </>
                      )}
                      {withdrawal.status === 'completed' && (
                        <Badge className="bg-green-600">
                          <CheckCircle className="w-3 h-3 mr-1" /> Approved
                        </Badge>
                      )}
                      {withdrawal.status === 'rejected' && (
                        <Badge variant="destructive">
                          <XCircle className="w-3 h-3 mr-1" /> Rejected
                        </Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
