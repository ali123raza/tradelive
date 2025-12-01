import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { AdminLayoutWrapper } from '@/components/AdminLayoutWrapper';
import { Bell, Send } from 'lucide-react';
import { queryClient } from '@/lib/queryClient';

interface User {
  id: string;
  username: string;
  email: string;
}

export default function AdminSendNotifications() {
  const { toast } = useToast();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notificationType, setNotificationType] = useState('info');

  const { data: users = [] } = useQuery({
    queryKey: ['/api/admin/users'],
    queryFn: async () => {
      const res = await fetch('/api/admin/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      return res.json();
    },
  });

  const sendNotificationMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          title,
          message,
          type: notificationType,
        }),
      });
      if (!res.ok) throw new Error('Failed to send notification');
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Notification sent successfully',
      });
      setSelectedUserId('');
      setTitle('');
      setMessage('');
      setNotificationType('info');
      queryClient.invalidateQueries({ queryKey: ['/api/admin/notifications'] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send notification',
        variant: 'destructive',
      });
    },
  });

  const handleSend = () => {
    if (!selectedUserId || !title || !message) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }
    sendNotificationMutation.mutate();
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Bell className="w-8 h-8" />
            Send Notifications
          </h1>
          <p className="text-muted-foreground">Send in-app notifications to users</p>
        </div>

        <Card className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Select User</label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
              data-testid="select-user"
            >
              <option value="">Choose a user...</option>
              {users.map((user: User) => (
                <option key={user.id} value={user.id}>
                  {user.username} ({user.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Notification Type</label>
            <select
              value={notificationType}
              onChange={(e) => setNotificationType(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
              data-testid="select-type"
            >
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notification title"
              data-testid="input-title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Message</label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Notification message"
              rows={4}
              data-testid="input-message"
            />
          </div>

          <Button
            onClick={handleSend}
            disabled={sendNotificationMutation.isPending}
            className="w-full"
            data-testid="button-send"
          >
            <Send className="w-4 h-4 mr-2" />
            {sendNotificationMutation.isPending ? 'Sending...' : 'Send Notification'}
          </Button>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
