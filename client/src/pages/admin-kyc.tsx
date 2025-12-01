import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { CheckCircle, XCircle, Eye, Download } from "lucide-react";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface PendingUser {
  id: string;
  username: string;
  email: string;
  kycStatus: string;
  createdAt: string;
  balance: string;
}

interface KycDocument {
  id: string;
  userId: string;
  documentType: string;
  status: string;
  frontImageUrl: string;
  fullName?: string;
}

export default function AdminKYC() {
  const { toast } = useToast();
  const [selectedUser, setSelectedUser] = useState<PendingUser | null>(null);
  const [selectedKyc, setSelectedKyc] = useState<KycDocument | null>(null);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const { data: pendingUsers = [], refetch } = useQuery<PendingUser[]>({
    queryKey: ["/api/admin/kyc/pending"],
    queryFn: async () => {
      const res = await fetch("/api/admin/kyc/pending");
      if (!res.ok) throw new Error("Failed to fetch pending KYC");
      return res.json();
    },
  });

  const { data: approvedUsers = [], refetch: refetchApproved } = useQuery<PendingUser[]>({
    queryKey: ["/api/admin/kyc/approved"],
    queryFn: async () => {
      const res = await fetch("/api/admin/kyc/approved");
      if (!res.ok) throw new Error("Failed to fetch approved KYC");
      return res.json();
    },
  });

  const handleViewKyc = async (user: PendingUser) => {
    try {
      const res = await fetch(`/api/admin/kyc/${user.id}/documents`);
      if (res.ok) {
        const kyc = await res.json();
        setSelectedKyc(kyc);
        setSelectedUser(user);
        setIsViewOpen(true);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to load KYC documents", variant: "destructive" });
    }
  };

  const approveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/kyc/${selectedUser?.id}/approve`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to approve KYC");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "KYC approved" });
      setIsApproveOpen(false);
      refetch();
      refetchApproved();
    },
    onError: () => toast({ title: "Error", description: "Failed to approve KYC", variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/kyc/${selectedUser?.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: rejectReason }),
      });
      if (!res.ok) throw new Error("Failed to reject KYC");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "KYC rejected" });
      setIsRejectOpen(false);
      setRejectReason("");
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to reject KYC", variant: "destructive" }),
  });

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">KYC Verification Queue</h1>
          <p className="text-muted-foreground">Review and approve/reject KYC verification requests</p>
        </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Pending Approvals</p>
            <p className="text-3xl font-bold text-yellow-600">{pendingUsers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Approved</p>
            <p className="text-3xl font-bold text-green-600">{approvedUsers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Users</p>
            <p className="text-3xl font-bold">{pendingUsers.length + approvedUsers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Volume</p>
            <p className="text-3xl font-bold">${(pendingUsers.reduce((sum, u) => sum + parseFloat(u.balance || "0"), 0) + approvedUsers.reduce((sum, u) => sum + parseFloat(u.balance || "0"), 0)).toFixed(0)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Approved KYC List */}
      {approvedUsers.length > 0 && (
        <Card className="border-green-200 dark:border-green-900">
          <CardHeader>
            <CardTitle className="text-green-600">Approved KYC Applications</CardTitle>
            <CardDescription>Successfully verified users</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {approvedUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-900"
                  data-testid={`row-kyc-approved-${user.id}`}
                >
                  <div className="flex-1">
                    <p className="font-semibold">{user.username}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <p className="text-xs text-muted-foreground">
                      Balance: ${parseFloat(user.balance).toFixed(2)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Dialog open={isViewOpen && selectedUser?.id === user.id} onOpenChange={setIsViewOpen}>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewKyc(user)}
                          data-testid={`button-view-kyc-approved-${user.id}`}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>KYC Documents - {user.username}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="font-medium text-muted-foreground">Username</p>
                              <p className="font-semibold">{user.username}</p>
                            </div>
                            <div>
                              <p className="font-medium text-muted-foreground">Email</p>
                              <p className="font-semibold">{user.email}</p>
                            </div>
                            <div>
                              <p className="font-medium text-muted-foreground">Balance</p>
                              <p className="font-semibold">${parseFloat(user.balance).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="font-medium text-muted-foreground">Status</p>
                              <Badge className="mt-1 bg-green-600">Verified</Badge>
                            </div>
                          </div>
                          
                          {selectedKyc?.frontImageUrl && (
                            <div>
                              <p className="text-sm font-medium mb-3">Uploaded Document</p>
                              <div className="border rounded-lg p-2 bg-muted">
                                <img 
                                  src={selectedKyc.frontImageUrl} 
                                  alt="KYC Document"
                                  className="w-full max-h-96 object-contain rounded"
                                  data-testid="kyc-document-image"
                                />
                              </div>
                              <a 
                                href={selectedKyc.frontImageUrl}
                                download
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline mt-2"
                                data-testid="button-download-kyc"
                              >
                                <Download className="w-4 h-4" />
                                Download Document
                              </a>
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pending KYC List */}
      <Card>
        <CardHeader>
          <CardTitle>Pending KYC Applications</CardTitle>
          <CardDescription>Review user documentation and approve or reject</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pendingUsers.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900"
                data-testid={`row-kyc-${user.id}`}
              >
                <div className="flex-1">
                  <p className="font-semibold">{user.username}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <p className="text-xs text-muted-foreground">
                    Applied: {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Dialog open={isViewOpen && selectedUser?.id === user.id} onOpenChange={setIsViewOpen}>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewKyc(user)}
                        data-testid={`button-view-kyc-${user.id}`}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>KYC Documents - {user.username}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-muted-foreground">Username</p>
                            <p className="font-semibold">{user.username}</p>
                          </div>
                          <div>
                            <p className="font-medium text-muted-foreground">Email</p>
                            <p className="font-semibold">{user.email}</p>
                          </div>
                          <div>
                            <p className="font-medium text-muted-foreground">Balance</p>
                            <p className="font-semibold">${parseFloat(user.balance).toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="font-medium text-muted-foreground">Status</p>
                            <Badge className="mt-1">{selectedKyc?.status}</Badge>
                          </div>
                        </div>
                        
                        {selectedKyc?.frontImageUrl && (
                          <div>
                            <p className="text-sm font-medium mb-3">Uploaded Document</p>
                            <div className="border rounded-lg p-2 bg-muted">
                              <img 
                                src={selectedKyc.frontImageUrl} 
                                alt="KYC Document"
                                className="w-full max-h-96 object-contain rounded"
                                data-testid="kyc-document-image"
                              />
                            </div>
                            <a 
                              href={selectedKyc.frontImageUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline mt-2"
                              data-testid="button-download-kyc"
                            >
                              <Download className="w-4 h-4" />
                              Download Document
                            </a>
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={isApproveOpen && selectedUser?.id === user.id} onOpenChange={setIsApproveOpen}>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        onClick={() => setSelectedUser(user)}
                        data-testid={`button-approve-${user.id}`}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Approve KYC - {user.username}?</DialogTitle>
                      </DialogHeader>
                      <p className="text-sm text-muted-foreground mb-4">Are you sure you want to approve this user's KYC verification?</p>
                      <Button
                        onClick={() => approveMutation.mutate()}
                        disabled={approveMutation.isPending}
                        className="w-full bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        {approveMutation.isPending ? 'Approving...' : 'Yes, Approve'}
                      </Button>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={isRejectOpen && selectedUser?.id === user.id} onOpenChange={setIsRejectOpen}>
                    <DialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setSelectedUser(user)}
                        data-testid={`button-reject-${user.id}`}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Reject
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Reject KYC - {user.username}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Rejection Reason</label>
                          <Textarea
                            placeholder="Enter reason for KYC rejection..."
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            data-testid="input-reject-reason"
                            className="mt-2"
                          />
                        </div>
                        <Button
                          onClick={() => rejectMutation.mutate()}
                          disabled={rejectMutation.isPending || !rejectReason}
                          className="w-full bg-red-600 hover:bg-red-700"
                        >
                          Reject KYC
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            ))}
            {pendingUsers.length === 0 && (
              <p className="text-center py-8 text-muted-foreground">No pending KYC applications</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
    </AdminLayoutWrapper>
  );
}
