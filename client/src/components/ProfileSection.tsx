import { useState, useRef, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Upload, Camera, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";

interface ProfileSectionProps {
  username: string;
  email: string;
  balance: number;
  kycStatus: 'pending' | 'verified' | 'rejected' | 'not_submitted';
  userAvatar?: string;
}

export default function ProfileSection({ username, email, balance, kycStatus, userAvatar }: ProfileSectionProps) {
  const { logout, refreshUser, user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [avatarUrl, setAvatarUrl] = useState<string>(userAvatar || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadPhotoMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await fetch('/api/profile/photo', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Failed to upload photo');
      return res.json();
    },
    onSuccess: (user) => {
      toast({ title: 'Success', description: 'Profile photo updated' });
      setAvatarUrl(user.avatar || '');
      refreshUser();
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to upload photo', variant: 'destructive' });
    },
  });

  // Load avatar from user context whenever it changes
  useEffect(() => {
    if (user?.avatar) {
      setAvatarUrl(user.avatar);
    }
  }, [user?.avatar]);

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

  const getKycBadge = () => {
    switch (kycStatus) {
      case 'verified':
        return <Badge className="bg-success text-success-foreground">Verified</Badge>;
      case 'pending':
        return <Badge variant="outline">Pending Review</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">Not Submitted</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-col items-center text-center mb-6">
          <Avatar className="w-24 h-24 mb-4">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={username} />}
            <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
              {username.slice(0, 2).toUpperCase()}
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
            {uploadPhotoMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 mr-2" />
                Change Photo
              </>
            )}
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Username</label>
            <Input value={username} readOnly data-testid="input-username" />
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Email</label>
            <Input value={email} readOnly data-testid="input-email" />
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Balance</label>
            <Input value={`$${balance.toLocaleString()}`} readOnly data-testid="input-balance" />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">KYC Verification</h3>
          {getKycBadge()}
        </div>
        
        {kycStatus === 'not_submitted' && (
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover-elevate cursor-pointer" data-testid="upload-zone-kyc">
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="font-medium mb-2">Upload ID Document</p>
            <p className="text-sm text-muted-foreground mb-4">
              Drag and drop or click to upload
            </p>
            <Button variant="outline" data-testid="button-upload-document">
              Choose File
            </Button>
          </div>
        )}

        {kycStatus === 'pending' && (
          <div className="bg-muted rounded-lg p-4 text-center">
            <p className="text-sm text-muted-foreground">
              Your documents are being reviewed. This usually takes 24-48 hours.
            </p>
          </div>
        )}

        {kycStatus === 'verified' && (
          <div className="bg-success/10 rounded-lg p-4 text-center">
            <p className="text-sm text-success-foreground">
              Your account is fully verified!
            </p>
          </div>
        )}
      </Card>

      <Button className="w-full" variant="outline" onClick={handleLogout} data-testid="button-logout">
        Log Out
      </Button>
    </div>
  );
}
