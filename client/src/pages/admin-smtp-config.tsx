import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Mail, Send, Check } from 'lucide-react';
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface SmtpConfig {
  smtpEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  smtpFromEmail: string;
  smtpFromName: string;
  smtpSecure: boolean;
}

export default function AdminSmtpConfig() {
  const { toast } = useToast();
  const [config, setConfig] = useState<SmtpConfig>({
    smtpEnabled: false,
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    smtpFromEmail: '',
    smtpFromName: 'TradeLive',
    smtpSecure: true,
  });
  const [loading, setLoading] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testLoading, setTestLoading] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/admin/smtp-config');
      if (res.ok) {
        setConfig(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch SMTP config:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/smtp-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });

      if (res.ok) {
        toast({
          title: 'Success',
          description: 'SMTP configuration saved successfully',
        });
        fetchConfig();
      } else {
        throw new Error('Failed to save');
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      toast({
        title: 'Error',
        description: 'Please enter a test email address',
        variant: 'destructive',
      });
      return;
    }

    setTestLoading(true);
    try {
      const res = await fetch('/api/admin/smtp-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail: testEmail }),
      });

      if (res.ok) {
        toast({
          title: 'Test Email Sent',
          description: `Test email sent to ${testEmail}`,
        });
      } else {
        throw new Error('Failed to send test email');
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setTestLoading(false);
    }
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
            <Mail className="w-6 h-6" />
            SMTP Configuration
          </h1>
          <p className="text-sm text-muted-foreground">Configure email server settings for platform notifications</p>
        </div>

      {/* SMTP Enable Toggle */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold">Enable SMTP</h2>
            <p className="text-sm text-muted-foreground">Enable email notifications</p>
          </div>
          <button
            onClick={() => setConfig({ ...config, smtpEnabled: !config.smtpEnabled })}
            className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
              config.smtpEnabled ? 'bg-primary' : 'bg-muted'
            }`}
            data-testid="toggle-smtp-enabled"
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                config.smtpEnabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
        {config.smtpEnabled && (
          <Badge className="bg-green-600">Active</Badge>
        )}
      </Card>

      {/* SMTP Settings */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">SMTP Server Settings</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-2">SMTP Host</label>
            <Input
              type="text"
              value={config.smtpHost}
              onChange={(e) => setConfig({ ...config, smtpHost: e.target.value })}
              placeholder="smtp.gmail.com"
              data-testid="input-smtp-host"
            />
            <p className="text-xs text-muted-foreground mt-1">e.g., smtp.gmail.com, smtp.sendgrid.net</p>
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">SMTP Port</label>
            <Input
              type="number"
              value={config.smtpPort}
              onChange={(e) => setConfig({ ...config, smtpPort: parseInt(e.target.value) })}
              placeholder="587"
              data-testid="input-smtp-port"
            />
            <p className="text-xs text-muted-foreground mt-1">Usually 587 (TLS) or 465 (SSL)</p>
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">SMTP Username</label>
            <Input
              type="text"
              value={config.smtpUser}
              onChange={(e) => setConfig({ ...config, smtpUser: e.target.value })}
              placeholder="your-email@gmail.com"
              data-testid="input-smtp-user"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">SMTP Password</label>
            <Input
              type="password"
              value={config.smtpPassword}
              onChange={(e) => setConfig({ ...config, smtpPassword: e.target.value })}
              placeholder="••••••••"
              data-testid="input-smtp-password"
            />
            <p className="text-xs text-muted-foreground mt-1">For Gmail, use App Password</p>
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">From Email Address</label>
            <Input
              type="email"
              value={config.smtpFromEmail}
              onChange={(e) => setConfig({ ...config, smtpFromEmail: e.target.value })}
              placeholder="noreply@cryptotrade.com"
              data-testid="input-smtp-from-email"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">From Name</label>
            <Input
              type="text"
              value={config.smtpFromName}
              onChange={(e) => setConfig({ ...config, smtpFromName: e.target.value })}
              placeholder="TradeLive"
              data-testid="input-smtp-from-name"
            />
          </div>
        </div>

        <div className="flex items-center gap-4 pt-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.smtpSecure}
              onChange={(e) => setConfig({ ...config, smtpSecure: e.target.checked })}
              className="w-4 h-4"
              data-testid="checkbox-smtp-secure"
            />
            <span className="text-sm">Use TLS/SSL Encryption</span>
          </label>
        </div>

        <Button
          onClick={handleSave}
          disabled={loading}
          className="w-full"
          data-testid="button-save-smtp"
        >
          <Check className="w-4 h-4 mr-2" />
          {loading ? 'Saving...' : 'Save SMTP Configuration'}
        </Button>
      </Card>

      {/* Test Email */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Test Email Configuration</h2>

        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium block mb-2">Test Email Address</label>
            <div className="flex gap-2">
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="test@example.com"
                data-testid="input-test-email"
              />
              <Button
                onClick={handleTestEmail}
                disabled={testLoading || !config.smtpEnabled}
                variant="outline"
                data-testid="button-send-test"
              >
                <Send className="w-4 h-4 mr-2" />
                {testLoading ? 'Sending...' : 'Send Test'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Send a test email to verify your SMTP configuration is working correctly
            </p>
          </div>
        </div>
      </Card>

      {/* Info */}
      <div className="p-4 bg-muted rounded-lg space-y-2">
        <p className="text-sm font-medium">Popular SMTP Providers:</p>
        <ul className="text-xs text-muted-foreground space-y-1">
          <li>• <strong>Gmail:</strong> smtp.gmail.com:587 (Use App Password)</li>
          <li>• <strong>SendGrid:</strong> smtp.sendgrid.net:587</li>
          <li>• <strong>Mailgun:</strong> smtp.mailgun.org:587</li>
          <li>• <strong>AWS SES:</strong> email-smtp.region.amazonaws.com:587</li>
        </ul>
      </div>
    </div>
    </AdminLayoutWrapper>
  );
}
