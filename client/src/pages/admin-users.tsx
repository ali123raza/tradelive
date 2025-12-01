import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { Search, Ban, Pause, Mail, Eye, Settings, Network, Upload, CheckCircle, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";

interface User {
  id: string;
  username: string;
  email: string;
  balance: string;
  creditScore?: number;
  isAdmin: boolean;
  accountStatus: string;
  suspensionReason?: string;
  kycStatus: string;
  createdAt: string;
}

export default function AdminUsers() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSuspendOpen, setIsSuspendOpen] = useState(false);
  const [isBanOpen, setIsBanOpen] = useState(false);
  const [isBalanceOpen, setIsBalanceOpen] = useState(false);
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [actionReason, setActionReason] = useState("");
  const [newBalance, setNewBalance] = useState("");
  const [balanceOperation, setBalanceOperation] = useState<"set" | "add" | "subtract">("set");
  const [detailsForm, setDetailsForm] = useState({ fullName: "", email: "", accountStatus: "active", newPassword: "", confirmPassword: "" });
  const [notificationData, setNotificationData] = useState({ title: "", message: "", type: "info" });
  const [creditScore, setCreditScore] = useState("");
  const [winRate, setWinRate] = useState("");
  const [isWinRateOpen, setIsWinRateOpen] = useState(false);
  const [kycFile, setKycFile] = useState<File | null>(null);
  const [isKycOpen, setIsKycOpen] = useState(false);
  const kycFileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: kycDocuments } = useQuery({
    queryKey: ["/api/admin/kyc", selectedUser?.id, "documents"],
    queryFn: async () => {
      if (!selectedUser) return null;
      const res = await fetch(`/api/admin/kyc/${selectedUser.id}/documents`);
      if (!res.ok) throw new Error("Failed to fetch KYC");
      return res.json();
    },
    enabled: !!selectedUser && isDetailsOpen,
  });

  const { data: users = [], refetch } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const res = await fetch("/api/admin/users");
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    },
  });

  const { data: userProfile } = useQuery({
    queryKey: ["/api/admin/users", selectedUser?.id, "profile"],
    queryFn: async () => {
      if (!selectedUser) return null;
      const res = await fetch(`/api/admin/users/${selectedUser.id}/profile`);
      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
    enabled: !!selectedUser && isProfileOpen,
  });

  const suspendMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: actionReason }),
      });
      if (!res.ok) throw new Error("Failed to suspend user");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "User suspended" });
      setIsSuspendOpen(false);
      setActionReason("");
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to suspend user", variant: "destructive" }),
  });

  const banMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/ban`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: actionReason }),
      });
      if (!res.ok) throw new Error("Failed to ban user");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "User banned" });
      setIsBanOpen(false);
      setActionReason("");
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to ban user", variant: "destructive" }),
  });

  const balanceMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/balance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newBalance }),
      });
      if (!res.ok) throw new Error("Failed to update balance");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Balance updated" });
      setIsBalanceOpen(false);
      setNewBalance("");
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to update balance", variant: "destructive" }),
  });

  const notifyMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notificationData),
      });
      if (!res.ok) throw new Error("Failed to send notification");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Notification sent" });
      setIsNotifyOpen(false);
      setNotificationData({ title: "", message: "", type: "info" });
    },
    onError: () => toast({ title: "Error", description: "Failed to send notification", variant: "destructive" }),
  });

  const detailsMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/details`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          balance: newBalance && balanceOperation !== "set" 
            ? (balanceOperation === "add" ? parseFloat(selectedUser?.balance || "0") + parseFloat(newBalance) : parseFloat(selectedUser?.balance || "0") - parseFloat(newBalance))
            : (newBalance || selectedUser?.balance),
          email: detailsForm.email || selectedUser?.email,
          accountStatus: detailsForm.accountStatus,
          password: detailsForm.newPassword || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to update details");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "User details updated" });
      setIsDetailsOpen(false);
      setNewBalance("");
      setDetailsForm({ fullName: "", email: "", accountStatus: "active", newPassword: "", confirmPassword: "" });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to update details", variant: "destructive" }),
  });

  const creditScoreMutation = useMutation({
    mutationFn: async () => {
      const score = parseInt(creditScore);
      if (isNaN(score) || score < 0 || score > 100) {
        throw new Error("Credit score must be between 0 and 100");
      }
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/credit-score`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creditScore: score }),
      });
      if (!res.ok) throw new Error("Failed to update credit score");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Credit score updated" });
      const score = parseInt(creditScore);
      setCreditScore("");
      // Update selected user with new credit score  
      if (selectedUser) {
        setSelectedUser({ ...selectedUser, creditScore: score });
      }
      // Force refetch
      refetch();
    },
    onError: (error: any) => toast({ title: "Error", description: error.message || "Failed to update credit score", variant: "destructive" }),
  });

  const winRateMutation = useMutation({
    mutationFn: async () => {
      const rate = parseInt(winRate);
      if (isNaN(rate) || rate < 0 || rate > 100) {
        throw new Error("Win rate must be between 0 and 100");
      }
      const res = await fetch(`/api/admin/users/${selectedUser?.id}/win-rate`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ winRatePercent: rate }),
      });
      if (!res.ok) throw new Error("Failed to update win rate");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Win rate updated" });
      setWinRate("");
      setIsWinRateOpen(false);
      refetch();
    },
    onError: (error: any) => toast({ title: "Error", description: error.message || "Failed to update win rate", variant: "destructive" }),
  });

  const kycUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      if (!selectedUser) throw new Error("No user selected");
      const formData = new FormData();
      formData.append("document", file);
      const res = await fetch(`/api/admin/kyc/${selectedUser.id}/upload`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Failed to upload KYC document");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "KYC document uploaded" });
      setKycFile(null);
      setIsKycOpen(false);
      refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/kyc", selectedUser?.id, "documents"] });
    },
    onError: (error: any) => toast({ title: "Error", description: error.message || "Failed to upload", variant: "destructive" }),
  });

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || u.accountStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100";
      case "suspended": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100";
      case "banned": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">User Management</h1>
          <p className="text-muted-foreground">Manage users, suspend/ban accounts, edit balances</p>
        </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by username or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 w-full"
                data-testid="input-user-search"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
                <SelectItem value="banned">Banned</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>Showing {filteredUsers.length} of {users.length} users</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-2 md:px-4">Username</th>
                  <th className="text-left py-3 px-2 md:px-4 hidden sm:table-cell">Email</th>
                  <th className="text-left py-3 px-2 md:px-4">Status</th>
                  <th className="text-right py-3 px-2 md:px-4 hidden md:table-cell">Balance</th>
                  <th className="text-center py-3 px-2 md:px-4 hidden lg:table-cell">Credit Score</th>
                  <th className="text-left py-3 px-2 md:px-4 hidden md:table-cell">KYC</th>
                  <th className="text-center py-3 px-2 md:px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b hover:bg-slate-50 dark:hover:bg-slate-900" data-testid={`row-user-${user.id}`}>
                    <td className="py-3 px-2 md:px-4 font-medium text-xs md:text-sm">{user.username}</td>
                    <td className="py-3 px-2 md:px-4 text-sm hidden sm:table-cell">{user.email}</td>
                    <td className="py-3 px-2 md:px-4">
                      <Badge className={getStatusColor(user.accountStatus)}>
                        {user.accountStatus}
                      </Badge>
                    </td>
                    <td className="py-3 px-2 md:px-4 text-right font-semibold hidden md:table-cell">${parseFloat(user.balance).toFixed(2)}</td>
                    <td className="py-3 px-2 md:px-4 text-center font-medium hidden lg:table-cell">{user.creditScore || 50}%</td>
                    <td className="py-3 px-2 md:px-4 text-sm hidden md:table-cell">{user.kycStatus}</td>
                    <td className="py-3 px-2 md:px-4">
                      <div className="flex gap-2 justify-center flex-wrap">
                        <Dialog open={isDetailsOpen && selectedUser?.id === user.id} onOpenChange={setIsDetailsOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-details-${user.id}`}
                              onClick={() => {
                                setSelectedUser(user);
                                setDetailsForm({ fullName: user.username, email: user.email, accountStatus: user.accountStatus, newPassword: "", confirmPassword: "" });
                                setNewBalance(user.balance);
                              }}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>User Detail - {user.username}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6">
                              {/* Balance Section */}
                              <div className="border-b pb-4">
                                <p className="font-semibold mb-3">Balance</p>
                                <p className="text-sm text-muted-foreground mb-2">${parseFloat(user.balance).toFixed(2)}</p>
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <Input
                                      type="number"
                                      placeholder="Enter amount"
                                      value={newBalance}
                                      onChange={(e) => setNewBalance(e.target.value)}
                                      data-testid="input-detail-balance"
                                    />
                                    <Select value={balanceOperation} onValueChange={(v: any) => setBalanceOperation(v)}>
                                      <SelectTrigger className="w-32">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="set">Set</SelectItem>
                                        <SelectItem value="add">Add</SelectItem>
                                        <SelectItem value="subtract">Subtract</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                              </div>

                              {/* Information Section */}
                              <div className="border-b pb-4">
                                <p className="font-semibold mb-3">Information</p>
                                <div className="space-y-3">
                                  <div>
                                    <label className="text-sm font-medium">Full Name</label>
                                    <Input
                                      value={detailsForm.fullName}
                                      onChange={(e) => setDetailsForm({ ...detailsForm, fullName: e.target.value })}
                                      data-testid="input-fullname"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Email</label>
                                    <Input
                                      type="email"
                                      value={detailsForm.email}
                                      onChange={(e) => setDetailsForm({ ...detailsForm, email: e.target.value })}
                                      data-testid="input-detail-email"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Account Status</label>
                                    <Select value={detailsForm.accountStatus} onValueChange={(status) => setDetailsForm({ ...detailsForm, accountStatus: status })}>
                                      <SelectTrigger data-testid="select-detail-status">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="suspended">Suspended</SelectItem>
                                        <SelectItem value="banned">Banned</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                              </div>

                              {/* Credit Score Section */}
                              <div className="border-b pb-4">
                                <p className="font-semibold mb-3">Credit Score</p>
                                <p className="text-sm text-muted-foreground mb-2">Current: {user.creditScore || 50}%</p>
                                <div className="space-y-2">
                                  <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="Enter score (0-100)"
                                    value={creditScore}
                                    onChange={(e) => setCreditScore(e.target.value)}
                                    data-testid="input-credit-score"
                                  />
                                  <Button
                                    onClick={() => creditScoreMutation.mutate()}
                                    disabled={creditScoreMutation.isPending || !creditScore}
                                    className="w-full"
                                    variant="outline"
                                  >
                                    Update Credit Score
                                  </Button>
                                </div>
                              </div>

                              {/* KYC Verification Section */}
                              <div className="border-b pb-4">
                                <div className="flex items-center justify-between mb-3">
                                  <p className="font-semibold">KYC Verification</p>
                                  <Badge variant={kycDocuments?.status === 'verified' ? 'default' : 'secondary'}>
                                    {kycDocuments?.status === 'verified' ? 'Verified' : kycDocuments?.status === 'pending' ? 'Pending' : 'Not Submitted'}
                                  </Badge>
                                </div>
                                {kycDocuments?.status === 'verified' && (
                                  <div className="flex items-center gap-2 mb-3 text-green-600">
                                    <CheckCircle className="h-4 w-4" />
                                    <span className="text-sm">KYC verification approved</span>
                                  </div>
                                )}
                                {kycDocuments?.status === 'rejected' && (
                                  <div className="flex items-center gap-2 mb-3 text-red-600">
                                    <AlertCircle className="h-4 w-4" />
                                    <span className="text-sm">{kycDocuments?.rejectionReason}</span>
                                  </div>
                                )}
                                <label className="w-full">
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="w-full" 
                                    data-testid="button-kyc-upload"
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      kycFileInputRef.current?.click();
                                    }}
                                  >
                                    <Upload className="h-4 w-4 mr-2" />
                                    Upload KYC Document
                                  </Button>
                                </label>
                              </div>

                              {/* Password Change Section */}
                              <div>
                                <p className="font-semibold mb-3">Password Change Option</p>
                                <div className="space-y-2">
                                  <div>
                                    <label className="text-sm font-medium">New Password</label>
                                    <Input
                                      type="password"
                                      placeholder="Leave empty to keep current password"
                                      value={detailsForm.newPassword}
                                      onChange={(e) => setDetailsForm({ ...detailsForm, newPassword: e.target.value })}
                                      data-testid="input-new-password"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-sm font-medium">Confirm Password</label>
                                    <Input
                                      type="password"
                                      placeholder="Confirm new password"
                                      value={detailsForm.confirmPassword}
                                      onChange={(e) => setDetailsForm({ ...detailsForm, confirmPassword: e.target.value })}
                                      data-testid="input-confirm-password"
                                    />
                                  </div>
                                </div>
                              </div>

                              <Button
                                onClick={() => {
                                  if (detailsForm.newPassword && detailsForm.newPassword !== detailsForm.confirmPassword) {
                                    toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
                                    return;
                                  }
                                  detailsMutation.mutate();
                                }}
                                disabled={detailsMutation.isPending}
                                className="w-full"
                              >
                                Update Information
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={isProfileOpen && selectedUser?.id === user.id} onOpenChange={setIsProfileOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-view-${user.id}`}
                              onClick={() => setSelectedUser(user)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>

                          <Button
                            size="icon"
                            variant="ghost"
                            data-testid={`button-view-tree-${user.id}`}
                            onClick={() => setLocation(`/admin/users/${user.id}/referral-tree`)}
                          >
                            <Network className="h-4 w-4" />
                          </Button>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>{user.username}'s Profile</DialogTitle>
                            </DialogHeader>
                            {userProfile && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-sm text-muted-foreground">Email</p>
                                    <p className="font-semibold">{userProfile.user.email}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-muted-foreground">Balance</p>
                                    <p className="font-semibold">${parseFloat(userProfile.user.balance).toFixed(2)}</p>
                                  </div>
                                </div>
                                <div>
                                  <p className="text-sm font-semibold mb-2">Recent Activity</p>
                                  <div className="max-h-64 overflow-y-auto space-y-2">
                                    {userProfile.activityHistory?.slice(0, 10).map((item: any, idx: number) => (
                                      <div key={idx} className="text-xs p-2 bg-slate-100 dark:bg-slate-800 rounded">
                                        <p>{item.action || item.asset}</p>
                                        <p className="text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <p className="text-sm font-semibold mb-2">Recent Trades ({userProfile.trades?.length || 0})</p>
                                  <div className="max-h-40 overflow-y-auto space-y-1 text-xs">
                                    {userProfile.trades?.slice(0, 5).map((t: any) => (
                                      <div key={t.id} className="p-1 bg-slate-50 dark:bg-slate-900">
                                        {t.asset} {t.direction} - ${t.amount} - {t.status}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>

                        <Dialog open={isBalanceOpen && selectedUser?.id === user.id} onOpenChange={setIsBalanceOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-balance-${user.id}`}
                              onClick={() => {
                                setSelectedUser(user);
                                setNewBalance(user.balance);
                              }}
                            >
                              💰
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit {user.username}'s Balance</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Input
                                type="number"
                                placeholder="New balance"
                                value={newBalance}
                                onChange={(e) => setNewBalance(e.target.value)}
                                data-testid="input-new-balance"
                              />
                              <Button
                                onClick={() => balanceMutation.mutate()}
                                disabled={balanceMutation.isPending}
                                className="w-full"
                              >
                                Update Balance
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={isSuspendOpen && selectedUser?.id === user.id} onOpenChange={setIsSuspendOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-suspend-${user.id}`}
                              onClick={() => setSelectedUser(user)}
                              disabled={user.accountStatus !== "active"}
                            >
                              <Pause className="h-4 w-4 text-yellow-500" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Suspend {user.username}?</DialogTitle>
                            </DialogHeader>
                            <Textarea
                              placeholder="Reason for suspension..."
                              value={actionReason}
                              onChange={(e) => setActionReason(e.target.value)}
                              data-testid="input-suspend-reason"
                            />
                            <Button
                              onClick={() => suspendMutation.mutate()}
                              disabled={suspendMutation.isPending || !actionReason}
                              className="w-full"
                            >
                              Suspend User
                            </Button>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={isBanOpen && selectedUser?.id === user.id} onOpenChange={setIsBanOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-ban-${user.id}`}
                              onClick={() => setSelectedUser(user)}
                              disabled={user.accountStatus === "banned"}
                            >
                              <Ban className="h-4 w-4 text-red-500" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Ban {user.username}?</DialogTitle>
                            </DialogHeader>
                            <Textarea
                              placeholder="Reason for ban..."
                              value={actionReason}
                              onChange={(e) => setActionReason(e.target.value)}
                              data-testid="input-ban-reason"
                            />
                            <Button
                              onClick={() => banMutation.mutate()}
                              disabled={banMutation.isPending || !actionReason}
                              className="w-full bg-red-600 hover:bg-red-700"
                            >
                              Ban User Permanently
                            </Button>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={isWinRateOpen && selectedUser?.id === user.id} onOpenChange={setIsWinRateOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-winrate-${user.id}`}
                              onClick={() => {
                                setSelectedUser(user);
                                setWinRate((user as any).winRatePercent?.toString() || "50");
                              }}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Set Win Rate for {user.username}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <p className="text-sm text-muted-foreground mb-2">Current: {(user as any).winRatePercent || 50}%</p>
                                <p className="text-xs text-muted-foreground mb-3">0% = All losses, 50% = 50/50, 100% = All wins</p>
                              </div>
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                placeholder="Enter win rate (0-100)"
                                value={winRate}
                                onChange={(e) => setWinRate(e.target.value)}
                                data-testid="input-win-rate"
                              />
                              <Button
                                onClick={() => winRateMutation.mutate()}
                                disabled={winRateMutation.isPending || !winRate}
                                className="w-full"
                              >
                                Update Win Rate
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={isNotifyOpen && selectedUser?.id === user.id} onOpenChange={setIsNotifyOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              data-testid={`button-notify-${user.id}`}
                              onClick={() => setSelectedUser(user)}
                            >
                              <Mail className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Send Notification to {user.username}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Input
                                placeholder="Title"
                                value={notificationData.title}
                                onChange={(e) => setNotificationData({ ...notificationData, title: e.target.value })}
                                data-testid="input-notify-title"
                              />
                              <Textarea
                                placeholder="Message"
                                value={notificationData.message}
                                onChange={(e) => setNotificationData({ ...notificationData, message: e.target.value })}
                                data-testid="input-notify-message"
                              />
                              <Select
                                value={notificationData.type}
                                onValueChange={(type) => setNotificationData({ ...notificationData, type })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="info">Info</SelectItem>
                                  <SelectItem value="success">Success</SelectItem>
                                  <SelectItem value="warning">Warning</SelectItem>
                                  <SelectItem value="error">Error</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                onClick={() => notifyMutation.mutate()}
                                disabled={notifyMutation.isPending || !notificationData.title || !notificationData.message}
                                className="w-full"
                              >
                                Send Notification
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredUsers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No users found</div>
            )}
          </div>
        </CardContent>
      </Card>
      
      <input
        ref={kycFileInputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            kycUploadMutation.mutate(file);
            e.target.value = '';
          }
        }}
        data-testid="input-kyc-file"
      />
      </div>
    </AdminLayoutWrapper>
  );
}
