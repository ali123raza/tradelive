import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import AdminControlPanel from "@/components/AdminControlPanel";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

export default function AdminSystemConfig() {
  const { toast } = useToast();
  const [config, setConfig] = useState({
    siteName: 'TradeLive',
    logoUrl: '',
    faviconUrl: '',
    headerColor: '#000000',
    footerText: '',
    contactEmail: '',
    supportUrl: '',
    termsUrl: '',
    privacyUrl: '',
    referralSignupMode: 'optional' as 'optional' | 'required',
    referralBonusAmount: '10',
  });
  const [smtpConfig, setSmtpConfig] = useState({
    host: '',
    port: '587',
    username: '',
    password: '',
    fromEmail: '',
  });
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [apiLimits, setApiLimits] = useState({
    requestsPerMinute: '100',
    maxConcurrentConnections: '50',
  });
  const [kycSettings, setKycSettings] = useState({
    requireKyc: false,
    maxRetries: '3',
    verificationTimeout: '7',
  });
  const [platformSettings, setPlatformSettings] = useState({
    globalWinRate: 42,
    payoutMultiplier: 85,
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/system-config');
        if (res.ok) {
          const data = await res.json();
          setConfig(data);
          // Load KYC settings if they exist in system config
          if (data.requireKyc !== undefined || data.maxRetries || data.verificationTimeout) {
            setKycSettings({
              requireKyc: data.requireKyc || false,
              maxRetries: data.maxRetries || '3',
              verificationTimeout: data.verificationTimeout || '7',
            });
          }
        }
        
        const settingsRes = await fetch('/api/admin/settings');
        if (settingsRes.ok) {
          const settings = await settingsRes.json();
          setPlatformSettings({
            globalWinRate: parseInt(settings.global_win_rate) || 42,
            payoutMultiplier: parseInt(settings.payout_multiplier) || 85,
          });
        }
      } catch (error) {
        console.error('Failed to load config');
      }
    };
    fetchConfig();
  }, []);

  const handleSave = async () => {
    try {
      const res = await fetch('/api/admin/system-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        toast({ title: 'Success', description: 'Configuration saved' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save configuration', variant: 'destructive' });
    }
  };

  const handleSaveKyc = async () => {
    try {
      const res = await fetch('/api/admin/kyc-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(kycSettings),
      });
      if (res.ok) {
        toast({ title: 'Success', description: 'KYC settings saved' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save KYC settings', variant: 'destructive' });
    }
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">System Configuration</h1>
          <p className="text-sm text-muted-foreground">Configure platform branding and settings</p>
        </div>

      <AdminControlPanel 
        initialPayout={platformSettings.payoutMultiplier}
        onSave={async (payout) => {
          try {
            const res = await fetch('/api/admin/settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ payoutMultiplier: payout }),
            });
            if (res.ok) {
              setPlatformSettings({ globalWinRate: 0, payoutMultiplier: payout });
              toast({
                title: 'Success',
                description: `Payout percentage updated to ${payout}%`,
              });
            } else {
              toast({
                title: 'Error',
                description: 'Failed to save payout settings',
                variant: 'destructive',
              });
            }
          } catch (error) {
            toast({
              title: 'Error',
              description: 'Failed to save payout settings',
              variant: 'destructive',
            });
          }
        }}
      />

      <Card className="p-6 space-y-4">
        <div>
          <label className="text-sm font-medium block mb-2">Site Name</label>
          <Input value={config.siteName} onChange={(e) => setConfig({...config, siteName: e.target.value})} />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Logo URL</label>
          <Input value={config.logoUrl} onChange={(e) => setConfig({...config, logoUrl: e.target.value})} placeholder="https://..." />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Header Color</label>
          <div className="flex gap-2">
            <input type="color" value={config.headerColor} onChange={(e) => setConfig({...config, headerColor: e.target.value})} className="w-12 h-10 rounded" />
            <Input value={config.headerColor} onChange={(e) => setConfig({...config, headerColor: e.target.value})} />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Footer Text</label>
          <Textarea value={config.footerText} onChange={(e) => setConfig({...config, footerText: e.target.value})} />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Contact Email</label>
          <Input value={config.contactEmail} onChange={(e) => setConfig({...config, contactEmail: e.target.value})} type="email" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-2">Support URL</label>
            <Input value={config.supportUrl} onChange={(e) => setConfig({...config, supportUrl: e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium block mb-2">Terms URL</label>
            <Input value={config.termsUrl} onChange={(e) => setConfig({...config, termsUrl: e.target.value})} />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Privacy URL</label>
          <Input value={config.privacyUrl} onChange={(e) => setConfig({...config, privacyUrl: e.target.value})} />
        </div>

        <Button onClick={handleSave} className="w-full">Save Configuration</Button>
      </Card>

      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-4">Referral Program Settings</h2>
        </div>

        <div>
          <label className="text-sm font-medium block mb-3">Registration Model</label>
          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="radio"
                id="optional"
                name="referralMode"
                value="optional"
                checked={config.referralSignupMode === 'optional'}
                onChange={(e) => setConfig({...config, referralSignupMode: e.target.value as 'optional' | 'required'})}
                className="w-4 h-4 cursor-pointer"
              />
              <label htmlFor="optional" className="ml-3 cursor-pointer">
                <span className="font-medium">Model 1: Optional Referral</span>
                <p className="text-sm text-muted-foreground">Users can signup normally or with referral code</p>
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="radio"
                id="required"
                name="referralMode"
                value="required"
                checked={config.referralSignupMode === 'required'}
                onChange={(e) => setConfig({...config, referralSignupMode: e.target.value as 'optional' | 'required'})}
                className="w-4 h-4 cursor-pointer"
              />
              <label htmlFor="required" className="ml-3 cursor-pointer">
                <span className="font-medium">Model 2: Required Referral</span>
                <p className="text-sm text-muted-foreground">Users must signup with valid referral code</p>
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Referral Bonus Amount (USDT)</label>
          <Input 
            type="number" 
            step="0.01"
            value={config.referralBonusAmount} 
            onChange={(e) => setConfig({...config, referralBonusAmount: e.target.value})}
            placeholder="10.00"
          />
          <p className="text-xs text-muted-foreground mt-1">Amount awarded to new users who sign up with a valid referral code</p>
        </div>

        <Button onClick={handleSave} className="w-full">Save Referral Settings</Button>
      </Card>

      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-4">SMTP Email Configuration</h2>
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">SMTP Host</label>
          <Input 
            value={smtpConfig.host} 
            onChange={(e) => setSmtpConfig({...smtpConfig, host: e.target.value})}
            placeholder="smtp.gmail.com"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">SMTP Port</label>
          <Input 
            type="number"
            value={smtpConfig.port} 
            onChange={(e) => setSmtpConfig({...smtpConfig, port: e.target.value})}
            placeholder="587"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">SMTP Username</label>
          <Input 
            value={smtpConfig.username} 
            onChange={(e) => setSmtpConfig({...smtpConfig, username: e.target.value})}
            placeholder="your-email@gmail.com"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">SMTP Password</label>
          <Input 
            type="password"
            value={smtpConfig.password} 
            onChange={(e) => setSmtpConfig({...smtpConfig, password: e.target.value})}
            placeholder="••••••••"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">From Email Address</label>
          <Input 
            type="email"
            value={smtpConfig.fromEmail} 
            onChange={(e) => setSmtpConfig({...smtpConfig, fromEmail: e.target.value})}
            placeholder="noreply@cryptotrade.com"
          />
        </div>

        <Button onClick={handleSave} className="w-full">Save SMTP Configuration</Button>
      </Card>

      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-4">System & Security Settings</h2>
        </div>

        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
          <div>
            <label className="text-sm font-medium block mb-1">Maintenance Mode</label>
            <p className="text-xs text-muted-foreground">Disable user access while performing maintenance</p>
          </div>
          <input 
            type="checkbox" 
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="w-5 h-5 cursor-pointer"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">API Requests Per Minute</label>
          <Input 
            type="number"
            value={apiLimits.requestsPerMinute} 
            onChange={(e) => setApiLimits({...apiLimits, requestsPerMinute: e.target.value})}
            placeholder="100"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Max Concurrent Connections</label>
          <Input 
            type="number"
            value={apiLimits.maxConcurrentConnections} 
            onChange={(e) => setApiLimits({...apiLimits, maxConcurrentConnections: e.target.value})}
            placeholder="50"
          />
        </div>

        <Button onClick={handleSave} className="w-full">Save System Settings</Button>
      </Card>

      <Card className="p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold mb-4">KYC Verification Settings</h2>
        </div>

        <div className="flex items-center justify-between p-4 bg-muted rounded-lg mb-4">
          <div>
            <label className="text-sm font-medium block mb-1">Require KYC</label>
            <p className="text-xs text-muted-foreground">Enforce KYC verification for all users</p>
          </div>
          <input 
            type="checkbox" 
            checked={kycSettings.requireKyc}
            onChange={(e) => setKycSettings({...kycSettings, requireKyc: e.target.checked})}
            className="w-5 h-5 cursor-pointer"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Max Verification Retries</label>
          <Input 
            type="number"
            value={kycSettings.maxRetries} 
            onChange={(e) => setKycSettings({...kycSettings, maxRetries: e.target.value})}
            placeholder="3"
          />
        </div>

        <div>
          <label className="text-sm font-medium block mb-2">Verification Timeout (Days)</label>
          <Input 
            type="number"
            value={kycSettings.verificationTimeout} 
            onChange={(e) => setKycSettings({...kycSettings, verificationTimeout: e.target.value})}
            placeholder="7"
          />
          <p className="text-xs text-muted-foreground mt-1">Time allowed for users to complete KYC verification</p>
        </div>

        <Button onClick={handleSaveKyc} className="w-full">Save KYC Settings</Button>
      </Card>
    </div>
    </AdminLayoutWrapper>
  );
}
