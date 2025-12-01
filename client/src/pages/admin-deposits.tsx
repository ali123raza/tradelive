import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle, XCircle, Clock, DollarSign, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";

interface Deposit {
  id: string;
  userId: string;
  amount: string;
  currency: string;
  method: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
  username?: string;
  email?: string;
}

export default function AdminDeposits() {
  const { toast } = useToast();
  const { refreshUser } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);

  const { data: deposits = [], refetch, isLoading } = useQuery<Deposit[]>({
    queryKey: ["/api/admin/deposits"],
    queryFn: async () => {
      const res = await fetch("/api/admin/deposits");
      if (!res.ok) throw new Error("Failed to fetch deposits");
      return res.json();
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (depositId: string) => {
      const res = await fetch(`/api/admin/deposits/${depositId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completed" }),
      });
      if (!res.ok) throw new Error("Failed to approve deposit");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Deposit approved" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      refreshUser();
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to approve deposit", variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: async (depositId: string) => {
      const res = await fetch(`/api/admin/deposits/${depositId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "rejected" }),
      });
      if (!res.ok) throw new Error("Failed to reject deposit");
      return res.json();
    },
    onSuccess: async () => {
      toast({ title: "Success", description: "Deposit rejected" });
      await queryClient.invalidateQueries({ queryKey: ["/api/admin/deposits"] });
      setTimeout(() => refetch(), 100);
    },
    onError: () => toast({ title: "Error", description: "Failed to reject deposit", variant: "destructive" }),
  });

  const filteredDeposits = deposits.filter(d => statusFilter === 'all' || d.status === statusFilter);
  const pendingCount = deposits.filter(d => d.status === 'pending').length;
  const completedCount = deposits.filter(d => d.status === 'completed').length;
  const rejectedCount = deposits.filter(d => d.status === 'rejected').length;
  const totalAmount = deposits.reduce((sum, d) => sum + parseFloat(d.amount || '0'), 0);

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Deposit Requests</h1>
          <p className="text-muted-foreground">Manage and approve user deposit requests</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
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
        <div className="flex gap-2 flex-wrap">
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

        {/* Deposits List */}
        <Card>
          <CardHeader>
            <CardTitle>Deposit Requests ({filteredDeposits.length})</CardTitle>
            <CardDescription>
              {statusFilter === 'all' ? 'All deposits' : `Showing ${statusFilter} deposits`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isLoading ? (
                <p className="text-center py-8 text-muted-foreground">Loading deposits...</p>
              ) : filteredDeposits.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No deposit requests</p>
              ) : (
                filteredDeposits.map(deposit => (
                  <div key={deposit.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-3 md:p-4 border rounded-lg hover:bg-muted/50 gap-3 md:gap-4" data-testid={`card-deposit-${deposit.id}`}>
                    {(deposit as any).proofUrl && (
                      <button
                        onClick={() => setSelectedProofUrl((deposit as any).proofUrl)}
                        className="flex-shrink-0 hover-elevate rounded border"
                        data-testid={`button-view-proof-${deposit.id}`}
                      >
                        <img src={(deposit as any).proofUrl} alt="Proof" className="h-16 w-16 object-cover rounded" />
                      </button>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-semibold">${parseFloat(deposit.amount).toFixed(2)} {deposit.currency}</p>
                          <p className="text-sm text-muted-foreground">{deposit.method}</p>
                          {(deposit as any).proofUrl && <p className="text-xs text-green-600">Proof uploaded</p>}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(deposit.createdAt).toLocaleString()}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      {deposit.status === 'pending' && (
                        <>
                          <Badge variant="outline" data-testid={`badge-status-${deposit.id}`}>
                            <Clock className="w-3 h-3 mr-1" /> Pending
                          </Badge>
                          <Button 
                            size="sm" 
                            onClick={() => approveMutation.mutate(deposit.id)}
                            disabled={approveMutation.isPending}
                            data-testid={`button-approve-${deposit.id}`}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" /> Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive" 
                            onClick={() => rejectMutation.mutate(deposit.id)}
                            disabled={rejectMutation.isPending}
                            data-testid={`button-reject-${deposit.id}`}
                          >
                            <XCircle className="w-4 h-4 mr-1" /> Reject
                          </Button>
                        </>
                      )}
                      {deposit.status === 'completed' && (
                        <Badge className="bg-green-600">
                          <CheckCircle className="w-3 h-3 mr-1" /> Approved
                        </Badge>
                      )}
                      {deposit.status === 'rejected' && (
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

      {/* Proof Image Modal */}
      <Dialog open={!!selectedProofUrl} onOpenChange={(open) => !open && setSelectedProofUrl(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Payment Proof</DialogTitle>
          </DialogHeader>
          {selectedProofUrl && (
            <div className="flex justify-center">
              <img src={selectedProofUrl} alt="Payment Proof" className="max-w-full max-h-96 rounded-lg border" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayoutWrapper>
  );
}
