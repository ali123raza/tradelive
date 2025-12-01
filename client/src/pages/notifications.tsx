import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Mail, Bell, CheckCircle, Trash2 } from 'lucide-react';

interface NotificationSettings {
  emailNotifications: boolean;
  tradeAlerts: boolean;
  depositAlerts: boolean;
  withdrawalAlerts: boolean;
  referralAlerts: boolean;
  securityAlerts: boolean;
  promotionalEmails: boolean;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  createdAt: string;
}

export default function Notifications() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('inbox');
  const [settings, setSettings] = useState<NotificationSettings>({
    emailNotifications: true,
    tradeAlerts: true,
    depositAlerts: true,
    withdrawalAlerts: true,
    referralAlerts: true,
    securityAlerts: true,
    promotionalEmails: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { data: notifications = [], isLoading: notificationsLoading, refetch: refetchNotifications } = useQuery({
    queryKey: ['/api/notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/user/notification-settings', { credentials: 'include' });
      if (res.ok) {
        setSettings(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch notification settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/user/notification-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        toast({
          title: 'Success',
          description: 'Notification settings saved',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to save settings',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleSetting = (key: keyof NotificationSettings) => {
    setSettings({ ...settings, [key]: !settings[key] });
  };

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      const res = await fetch(`/api/notifications/${notificationId}/read`, { method: 'PUT', credentials: 'include' });
      if (res.ok) {
        refetchNotifications();
      }
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handleDelete = async (notificationId: string) => {
    try {
      const res = await fetch(`/api/notifications/${notificationId}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) {
        refetchNotifications();
        toast({ title: 'Success', description: 'Notification deleted' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete notification', variant: 'destructive' });
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'success': return 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800';
      case 'warning': return 'bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800';
      case 'error': return 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800';
      default: return 'bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
          <Bell className="w-6 h-6" />
          Notifications
        </h1>
        <p className="text-sm text-muted-foreground">Manage your notifications and preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setActiveTab('inbox')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === 'inbox'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
          data-testid="tab-inbox"
        >
          Inbox ({notifications.filter((n: Notification) => !n.read).length})
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            activeTab === 'settings'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
          data-testid="tab-settings"
        >
          Preferences
        </button>
      </div>

      {activeTab === 'inbox' ? (
        <div className="space-y-4">
          {notificationsLoading ? (
            <div className="text-center p-8">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <Card className="p-8 text-center">
              <Bell className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No notifications yet</p>
            </Card>
          ) : (
            notifications.map((notification: Notification) => (
              <Card
                key={notification.id}
                className={`p-4 ${getTypeColor(notification.type)} border ${
                  notification.read ? 'opacity-60' : 'opacity-100'
                }`}
                data-testid={`notification-${notification.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold">{notification.title}</h3>
                    <p className="text-sm mt-1">{notification.message}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {!notification.read && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkAsRead(notification.id)}
                        data-testid={`button-mark-read-${notification.id}`}
                      >
                        Mark read
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(notification.id)}
                      data-testid={`button-delete-${notification.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="text-center p-8">Loading settings...</div>
          ) : (
            <>
              {/* Master Email Toggle */}
              <Card className="p-6 space-y-4 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5" />
                <div>
                  <h3 className="font-semibold">Email Notifications</h3>
                  <p className="text-sm text-muted-foreground">Receive all notifications via email</p>
                </div>
              </div>
              <button
                onClick={() => toggleSetting('emailNotifications')}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                  settings.emailNotifications ? 'bg-primary' : 'bg-muted'
                }`}
                data-testid="toggle-email-notifications"
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                    settings.emailNotifications ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </Card>

          {/* Notification Categories */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold">Notification Types</h2>

            {[
              { key: 'tradeAlerts' as const, label: 'Trade Alerts', desc: 'Notifications for trade confirmations' },
              { key: 'depositAlerts' as const, label: 'Deposit Alerts', desc: 'Notifications for deposits' },
              { key: 'withdrawalAlerts' as const, label: 'Withdrawal Alerts', desc: 'Notifications for withdrawals' },
              { key: 'referralAlerts' as const, label: 'Referral Alerts', desc: 'Notifications for referral earnings' },
              { key: 'securityAlerts' as const, label: 'Security Alerts', desc: 'Important security notifications' },
              { key: 'promotionalEmails' as const, label: 'Promotional Emails', desc: 'Offers and promotional content' },
            ].map((setting) => (
              <div key={setting.key} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                <div>
                  <p className="font-medium">{setting.label}</p>
                  <p className="text-sm text-muted-foreground">{setting.desc}</p>
                </div>
                <button
                  onClick={() => toggleSetting(setting.key)}
                  className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                    settings[setting.key] ? 'bg-primary' : 'bg-muted'
                  }`}
                  data-testid={`toggle-${setting.key}`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                      settings[setting.key] ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </Card>

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full"
            data-testid="button-save-notifications"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </Button>

              {/* Info */}
              <div className="p-4 bg-muted rounded-lg text-sm text-muted-foreground">
                <p>Your email address and notification settings are securely stored and will never be shared with third parties.</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
