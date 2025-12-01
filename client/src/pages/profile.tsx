import { useState, useRef, useEffect } from 'react';
import { useAuth } from "@/lib/auth";
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Share2, TrendingUp, Network, Camera, Lock, LogOut, Upload } from 'lucide-react';

interface ReferralData {
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  totalEarnings: number;
  pendingEarnings: number;
  referrals: Array<{ username: string; email: string; joinedAt: string; status: string }>;
}

export default function Profile() {
  const { user, logout, refreshUser } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [referralData, setReferralData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string>(user?.avatar || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isKycDialogOpen, setIsKycDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const kycFileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    fetchReferralData();
    if (user?.avatar) {
      setAvatarUrl(user.avatar);
    }
  }, [user?.avatar]);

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

  const uploadPhotoMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await fetch('/api/profile/photo', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) throw new Error('Failed to upload photo');
      return res.json();
    },
    onSuccess: (updatedUser) => {
      toast({ title: 'Success', description: 'Profile photo updated' });
      setAvatarUrl(updatedUser.avatar || '');
      refreshUser();
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to upload photo', variant: 'destructive' });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/profile/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: newPassword }),
      });
      if (!res.ok) throw new Error('Failed to change password');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Password changed successfully' });
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message || 'Failed to change password', variant: 'destructive' });
    },
  });

  const kycUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('document', file);
      const res = await fetch('/api/user/kyc/upload', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!res.ok) throw new Error('Failed to upload KYC document');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'KYC document submitted for review' });
      setIsKycDialogOpen(false);
      refreshUser();
      queryClient.invalidateQueries({ queryKey: ['/api/user/referrals'] });
      if (kycFileInputRef.current) {
        kycFileInputRef.current.value = '';
      }
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message || 'Failed to upload document', variant: 'destructive' });
    },
  });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadPhotoMutation.mutate(file);
    }
  };

  const handleChangePhoto = () => {
    fileInputRef.current?.click();
  };

  const handleLogout = async () => {
    await logout();
    setLocation('/login');
  };

  const handlePasswordChange = () => {
    if (!newPassword || !confirmPassword) {
      toast({ title: 'Error', description: 'Please fill in all password fields', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: 'Error', description: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    passwordMutation.mutate();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: 'Referral link copied to clipboard',
    });
  };

  const getKycBadge = () => {
    if (!user) return null;
    switch (user.kycStatus) {
      case 'verified':
        return <Badge className="bg-green-600">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-600">Pending Review</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">Not Submitted</Badge>;
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold mb-2">My Profile</h1>
        <p className="text-muted-foreground">Manage your account, security, and verification</p>
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle>Account Information</CardTitle>
          <CardDescription>Your profile details and account status</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Section */}
          <div className="flex flex-col items-center text-center">
            <Avatar className="w-24 h-24 mb-4">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={user.username} />}
              <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                {user.username.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
              data-testid="input-profile-photo"
            />
            <Button
              variant="outline"
              size="sm"
              data-testid="button-change-avatar"
              onClick={handleChangePhoto}
              disabled={uploadPhotoMutation.isPending}
            >
              <Camera className="w-4 h-4 mr-2" />
              {uploadPhotoMutation.isPending ? 'Uploading...' : 'Change Photo'}
            </Button>
          </div>

          <Separator />

          {/* Profile Details Grid */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Username */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Username</label>
              <p className="text-lg font-semibold mt-1">{user.username}</p>
            </div>

            {/* Email */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Email Address</label>
              <p className="text-lg font-semibold mt-1">{user.email}</p>
            </div>

            {/* UID */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">User ID (UID)</label>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-lg font-semibold font-mono">{(user as any).uid || 'N/A'}</p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard.writeText((user as any).uid || '');
                    toast({
                      title: 'Copied',
                      description: 'UID copied to clipboard',
                    });
                  }}
                  data-testid="button-copy-uid"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Balance */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Total Balance</label>
              <p className="text-lg font-semibold text-green-600 mt-1">${parseFloat(user.balance).toFixed(2)}</p>
            </div>

            {/* KYC Status */}
            <div>
              <label className="text-sm font-medium text-muted-foreground">KYC Verification</label>
              <div className="mt-2">
                {getKycBadge()}
              </div>
            </div>
          </div>

          {/* KYC Note */}
          {user.kycStatus === 'not_submitted' && (
            <div className="p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-200 dark:border-yellow-800">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                Complete KYC verification to unlock higher trading limits and withdrawal capabilities.
              </p>
              <Dialog open={isKycDialogOpen} onOpenChange={setIsKycDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    size="sm" 
                    className="mt-2"
                    data-testid="button-start-kyc"
                  >
                    Start KYC Verification
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload KYC Document</DialogTitle>
                    <DialogDescription>
                      Upload a clear photo or scan of your government-issued ID (Passport, Driver's License, or National ID)
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <input
                      ref={kycFileInputRef}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          kycUploadMutation.mutate(file);
                        }
                      }}
                      data-testid="input-kyc-file"
                    />
                    <div 
                      className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => kycFileInputRef.current?.click()}
                      data-testid="kyc-upload-zone"
                    >
                      <Upload className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                      <p className="font-medium">Click to select document</p>
                      <p className="text-xs text-muted-foreground mt-1">PDF, JPG, or PNG (Max 5MB)</p>
                    </div>
                    <Button
                      onClick={() => kycFileInputRef.current?.click()}
                      disabled={kycUploadMutation.isPending}
                      className="w-full"
                    >
                      {kycUploadMutation.isPending ? 'Uploading...' : 'Choose File'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Security Card */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5" />
            Security
          </CardTitle>
          <CardDescription>Change your password and manage security settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">New Password</label>
              <Input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1"
                data-testid="input-new-password"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Confirm Password</label>
              <Input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1"
                data-testid="input-confirm-password"
              />
            </div>
            <Button
              onClick={handlePasswordChange}
              disabled={passwordMutation.isPending}
              className="w-full"
            >
              {passwordMutation.isPending ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Referral Program Card */}
      {!loading && referralData && (
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Referral Program
                </CardTitle>
                <CardDescription>Earn commissions by referring friends</CardDescription>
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
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Referral Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Referral Code</p>
                <p className="text-sm font-bold font-mono break-all">{referralData.referralCode}</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Total Referrals</p>
                <p className="text-lg font-bold">{referralData.totalReferrals}</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Total Earnings</p>
                <p className="text-lg font-bold text-green-600">${referralData.totalEarnings.toFixed(2)}</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Pending</p>
                <p className="text-lg font-bold text-yellow-600">${referralData.pendingEarnings.toFixed(2)}</p>
              </div>
            </div>

            {/* Referral Link */}
            <div className="space-y-3">
              <h3 className="font-semibold">Share Your Referral Link</h3>
              <div className="flex gap-2">
                <div className="flex-1 p-3 bg-muted rounded-lg font-mono text-sm break-all overflow-hidden">
                  {referralData.referralLink}
                </div>
                <Button
                  onClick={() => copyToClipboard(referralData.referralLink)}
                  size="icon"
                  variant="outline"
                  data-testid="button-copy-referral"
                >
                  <Copy className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent('Join via my referral: ' + referralData.referralLink)}`)}
                  size="icon"
                  variant="outline"
                >
                  <Share2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Referrals List */}
            {referralData.referrals.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-semibold">Your Referrals ({referralData.referrals.length})</h3>
                <div className="space-y-2 max-h-64 overflow-auto">
                  {referralData.referrals.map((ref, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                      <div>
                        <p className="font-medium">{ref.username}</p>
                        <p className="text-xs text-muted-foreground">{ref.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">{ref.joinedAt}</p>
                        <Badge variant="outline" className="mt-1">{ref.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Logout Card */}
      <Card className="border-red-200 dark:border-red-900">
        <CardContent className="pt-6">
          <Button
            onClick={handleLogout}
            variant="destructive"
            className="w-full"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
