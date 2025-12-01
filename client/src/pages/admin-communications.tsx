import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Bell, MessageSquare, Trash2, Edit2 } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  active: boolean;
  createdAt: string;
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  active: boolean;
  createdAt: string;
}

interface BulkMessage {
  id: string;
  title: string;
  type: string;
  channel: string;
  status: string;
  sentCount: number;
  failedCount: number;
  createdAt: string;
}

export default function AdminCommunications() {
  const [showNewTemplate, setShowNewTemplate] = useState(false);
  const [showNewAnnouncement, setShowNewAnnouncement] = useState(false);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', type: 'info', message: '' });
  const [templateForm, setTemplateForm] = useState({ name: '', subject: '', content: '' });
  const [messageForm, setMessageForm] = useState({ title: '', type: 'alert', channel: 'in_app', content: '' });

  const { data: templates = [] } = useQuery<EmailTemplate[]>({
    queryKey: ["/api/admin/email-templates"],
    queryFn: async () => {
      const res = await fetch("/api/admin/email-templates");
      if (!res.ok) throw new Error("Failed to fetch templates");
      return res.json();
    },
  });

  const { data: announcements = [] } = useQuery<Announcement[]>({
    queryKey: ["/api/admin/announcements"],
    queryFn: async () => {
      const res = await fetch("/api/admin/announcements");
      if (!res.ok) throw new Error("Failed to fetch announcements");
      return res.json();
    },
  });

  const { data: bulkMessages = [] } = useQuery<BulkMessage[]>({
    queryKey: ["/api/admin/bulk-messages"],
    queryFn: async () => {
      const res = await fetch("/api/admin/bulk-messages");
      if (!res.ok) throw new Error("Failed to fetch messages");
      return res.json();
    },
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/admin/announcements', announcementForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      setAnnouncementForm({ title: '', type: 'info', message: '' });
      setShowNewAnnouncement(false);
    },
  });

  const createTemplateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/admin/email-templates', templateForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/email-templates"] });
      setTemplateForm({ name: '', subject: '', content: '' });
      setShowNewTemplate(false);
    },
  });

  const createMessageMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/admin/bulk-messages', messageForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bulk-messages"] });
      setMessageForm({ title: '', type: 'alert', channel: 'in_app', content: '' });
      setShowNewMessage(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (data: { type: string; id: string }) => {
      return apiRequest('DELETE', `/api/admin/${data.type}/${data.id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/email-templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/announcements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bulk-messages"] });
    },
  });

  const getTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'alert': 'bg-orange-100 text-orange-800 dark:bg-orange-900',
      'announcement': 'bg-blue-100 text-blue-800 dark:bg-blue-900',
      'promotion': 'bg-green-100 text-green-800 dark:bg-green-900',
      'info': 'bg-blue-100 text-blue-800 dark:bg-blue-900',
      'warning': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900',
      'success': 'bg-green-100 text-green-800 dark:bg-green-900',
      'error': 'bg-red-100 text-red-800 dark:bg-red-900',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'draft': 'bg-gray-100 text-gray-800 dark:bg-gray-900',
      'scheduled': 'bg-blue-100 text-blue-800 dark:bg-blue-900',
      'sent': 'bg-green-100 text-green-800 dark:bg-green-900',
      'failed': 'bg-red-100 text-red-800 dark:bg-red-900',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Communications & Notifications</h1>
          <p className="text-muted-foreground">Manage announcements, email templates, and bulk messages</p>
        </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Email Templates</p>
            <p className="text-2xl font-bold mt-1">{templates.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active Announcements</p>
            <p className="text-2xl font-bold mt-1">{announcements.filter(a => a.active).length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Sent Messages</p>
            <p className="text-2xl font-bold mt-1">{bulkMessages.filter(m => m.status === 'sent').length}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="announcements" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="announcements">
            <Bell className="h-4 w-4 mr-2" />
            Announcements
          </TabsTrigger>
          <TabsTrigger value="templates">
            <Mail className="h-4 w-4 mr-2" />
            Email Templates
          </TabsTrigger>
          <TabsTrigger value="messages">
            <MessageSquare className="h-4 w-4 mr-2" />
            Bulk Messages
          </TabsTrigger>
        </TabsList>

        {/* Announcements Tab */}
        <TabsContent value="announcements">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Announcements & Banners</CardTitle>
                <CardDescription>Display messages to all users in-app</CardDescription>
              </div>
              <Button onClick={() => setShowNewAnnouncement(!showNewAnnouncement)} data-testid="button-new-announcement">
                + New Announcement
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {showNewAnnouncement && (
                <div className="border rounded-lg p-4 bg-muted space-y-3 text-[#212121]">
                  <input
                    type="text"
                    placeholder="Announcement title"
                    value={announcementForm.title}
                    onChange={(e) => setAnnouncementForm({...announcementForm, title: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    data-testid="input-announcement-title"
                  />
                  <select value={announcementForm.type} onChange={(e) => setAnnouncementForm({...announcementForm, type: e.target.value})} className="w-full px-3 py-2 border rounded text-sm" data-testid="select-announcement-type">
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="promotion">Promotion</option>
                  </select>
                  <textarea
                    placeholder="Message content"
                    value={announcementForm.message}
                    onChange={(e) => setAnnouncementForm({...announcementForm, message: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    rows={3}
                    data-testid="textarea-announcement-message"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => createAnnouncementMutation.mutate()} disabled={createAnnouncementMutation.isPending || !announcementForm.title || !announcementForm.message} data-testid="button-create-announcement">{createAnnouncementMutation.isPending ? 'Creating...' : 'Create'}</Button>
                    <Button size="sm" variant="outline" className="text-foreground" onClick={() => {setShowNewAnnouncement(false); setAnnouncementForm({title: '', type: 'info', message: ''});}} data-testid="button-cancel-announcement">Cancel</Button>
                  </div>
                </div>
              )}
              {announcements.length > 0 ? (
                announcements.map((announcement) => (
                  <div
                    key={announcement.id}
                    className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted"
                    data-testid={`row-announcement-${announcement.id}`}
                  >
                    <Bell className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{announcement.title}</span>
                        <Badge className={getTypeColor(announcement.type)}>{announcement.type}</Badge>
                        {announcement.active && <Badge variant="outline" className="bg-green-50">Active</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{announcement.message}</p>
                      <div className="flex gap-2 mt-2">
                        <Button size="sm" variant="outline" data-testid={`button-edit-${announcement.id}`}>
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteMutation.mutate({ type: 'announcements', id: announcement.id })}
                          data-testid={`button-delete-${announcement.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-8 text-muted-foreground">No announcements yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Email Templates Tab */}
        <TabsContent value="templates">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Email Templates</CardTitle>
                <CardDescription>Manage email templates for automated communications</CardDescription>
              </div>
              <Button onClick={() => setShowNewTemplate(!showNewTemplate)} data-testid="button-new-template">
                + New Template
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {showNewTemplate && (
                <div className="border rounded-lg p-4 bg-muted space-y-3 text-[#0a0a0a]">
                  <input
                    type="text"
                    placeholder="Template name (e.g., Welcome Email)"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({...templateForm, name: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    data-testid="input-template-name"
                  />
                  <input
                    type="text"
                    placeholder="Email subject"
                    value={templateForm.subject}
                    onChange={(e) => setTemplateForm({...templateForm, subject: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    data-testid="input-template-subject"
                  />
                  <textarea
                    placeholder="Email content (use {{variable}} for dynamic content)"
                    value={templateForm.content}
                    onChange={(e) => setTemplateForm({...templateForm, content: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    rows={4}
                    data-testid="textarea-template-content"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => createTemplateMutation.mutate()} disabled={createTemplateMutation.isPending || !templateForm.name || !templateForm.subject || !templateForm.content} data-testid="button-create-template">{createTemplateMutation.isPending ? 'Creating...' : 'Create Template'}</Button>
                    <Button size="sm" variant="outline" className="text-foreground" onClick={() => {setShowNewTemplate(false); setTemplateForm({name: '', subject: '', content: ''});}} data-testid="button-cancel-template">Cancel</Button>
                  </div>
                </div>
              )}
              {templates.length > 0 ? (
                templates.map((template) => (
                  <div
                    key={template.id}
                    className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted"
                    data-testid={`row-template-${template.id}`}
                  >
                    <Mail className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{template.name}</span>
                        {template.active && <Badge variant="outline" className="bg-green-50">Active</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">Subject: {template.subject}</p>
                      <div className="flex gap-2 mt-2">
                        <Button size="sm" variant="outline" data-testid={`button-edit-template-${template.id}`}>
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteMutation.mutate({ type: 'email-templates', id: template.id })}
                          data-testid={`button-delete-template-${template.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-8 text-muted-foreground">No templates yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bulk Messages Tab */}
        <TabsContent value="messages">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Bulk Messages</CardTitle>
                <CardDescription>Send messages to multiple users at once</CardDescription>
              </div>
              <Button onClick={() => setShowNewMessage(!showNewMessage)} data-testid="button-new-message">
                + Send Message
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {showNewMessage && (
                <div className="border rounded-lg p-4 bg-muted space-y-3 text-[#000000]">
                  <input
                    type="text"
                    placeholder="Message title"
                    value={messageForm.title}
                    onChange={(e) => setMessageForm({...messageForm, title: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    data-testid="input-message-title"
                  />
                  <select value={messageForm.type} onChange={(e) => setMessageForm({...messageForm, type: e.target.value})} className="w-full px-3 py-2 border rounded text-sm" data-testid="select-message-type">
                    <option value="alert">Alert</option>
                    <option value="announcement">Announcement</option>
                    <option value="promotion">Promotion</option>
                  </select>
                  <select value={messageForm.channel} onChange={(e) => setMessageForm({...messageForm, channel: e.target.value})} className="w-full px-3 py-2 border rounded text-sm" data-testid="select-message-channel">
                    <option value="in_app">In-App Notification</option>
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                  </select>
                  <textarea
                    placeholder="Message content"
                    value={messageForm.content}
                    onChange={(e) => setMessageForm({...messageForm, content: e.target.value})}
                    className="w-full px-3 py-2 border rounded text-sm"
                    rows={3}
                    data-testid="textarea-message-content"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => createMessageMutation.mutate()} disabled={createMessageMutation.isPending || !messageForm.title || !messageForm.content} data-testid="button-send-message">{createMessageMutation.isPending ? 'Sending...' : 'Send Now'}</Button>
                    <Button size="sm" variant="outline" className="text-foreground" onClick={() => {setShowNewMessage(false); setMessageForm({title: '', type: 'alert', channel: 'in_app', content: ''});}} data-testid="button-cancel-message">Cancel</Button>
                  </div>
                </div>
              )}
              {bulkMessages.length > 0 ? (
                bulkMessages.map((message) => (
                  <div
                    key={message.id}
                    className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted"
                    data-testid={`row-message-${message.id}`}
                  >
                    <MessageSquare className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{message.title}</span>
                        <Badge className={getTypeColor(message.type)}>{message.type}</Badge>
                        <Badge className={getStatusColor(message.status)}>{message.status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">Channel: {message.channel.replace('_', ' ')}</p>
                      <p className="text-xs text-muted-foreground">Sent: {message.sentCount} • Failed: {message.failedCount}</p>
                      <div className="flex gap-2 mt-2">
                        <Button size="sm" variant="outline" data-testid={`button-view-${message.id}`}>View</Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => deleteMutation.mutate({ type: 'bulk-messages', id: message.id })}
                          data-testid={`button-delete-message-${message.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-8 text-muted-foreground">No messages sent yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </AdminLayoutWrapper>
  );
}
