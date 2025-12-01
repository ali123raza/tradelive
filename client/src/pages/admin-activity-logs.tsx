import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  createdAt: string;
}

export default function AdminActivityLogs() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('/api/admin/activity-logs');
        if (res.ok) setLogs(await res.json());
      } catch (error) {
        toast({ title: 'Error', description: 'Failed to load activity logs', variant: 'destructive' });
      }
    };
    fetchLogs();
  }, [toast]);

  const getActionColor = (action: string) => {
    if (action.includes('trade')) return 'bg-blue-500';
    if (action.includes('deposit')) return 'bg-green-500';
    if (action.includes('withdrawal')) return 'bg-purple-500';
    if (action.includes('login')) return 'bg-yellow-500';
    return 'bg-gray-500';
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">Activity Logs</h1>
          <p className="text-sm text-muted-foreground">Platform activity history</p>
        </div>

      <div className="space-y-3">
        {logs.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">No activity yet</p>
          </Card>
        ) : (
          logs.map(log => (
            <Card key={log.id} className="p-4">
              <div className="flex items-start gap-4">
                <div className={`${getActionColor(log.action)} rounded-full p-2 text-white`}>
                  <Activity className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold capitalize">{log.action.replace('_', ' ')}</p>
                  <p className="text-sm text-muted-foreground">{log.details}</p>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(log.createdAt).toLocaleString()}</p>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
    </AdminLayoutWrapper>
  );
}
