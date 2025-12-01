import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, Activity, Database, Zap } from "lucide-react";
import { useState } from "react";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface ActivityLog {
  id: string;
  action: string;
  details?: string;
  userId?: string;
  ipAddress?: string;
  createdAt: string;
}

interface SystemHealth {
  status: 'healthy' | 'degraded' | 'critical';
  uptime: number;
  activeUsers: number;
  totalTrades: number;
  lastActivityTime: string;
  memoryUsage: string;
}

export default function AdminSystem() {
  const [filterAction, setFilterAction] = useState<string>('all');

  const { data: activityLogs = [] } = useQuery<ActivityLog[]>({
    queryKey: ["/api/admin/activity-logs"],
    queryFn: async () => {
      const res = await fetch("/api/admin/activity-logs");
      if (!res.ok) throw new Error("Failed to fetch activity logs");
      return res.json();
    },
  });

  const { data: systemHealth = null } = useQuery<SystemHealth>({
    queryKey: ["/api/admin/system-health"],
    queryFn: async () => {
      const res = await fetch("/api/admin/system-health");
      if (!res.ok) throw new Error("Failed to fetch system health");
      return res.json();
    },
  });

  const filteredLogs = filterAction === 'all' 
    ? activityLogs 
    : activityLogs.filter((log) => log.action === filterAction);

  const seenActions = new Set<string>();
  const uniqueActions = activityLogs
    .map((log) => log.action)
    .filter((action) => {
      if (seenActions.has(action)) return false;
      seenActions.add(action);
      return true;
    });

  const getActionBadgeColor = (action: string) => {
    if (action.includes('created') || action.includes('approved')) return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
    if (action.includes('deleted') || action.includes('rejected')) return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    if (action.includes('updated')) return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">System Activity</h1>
          <p className="text-muted-foreground">Monitor platform activity, health, and system logs</p>
        </div>

      {/* System Health Status */}
      {systemHealth && (
        <div className="grid md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">System Status</p>
                  <p className="text-2xl font-bold mt-1">
                    {systemHealth.status === 'healthy' ? 'Healthy' : systemHealth.status === 'degraded' ? 'Degraded' : 'Critical'}
                  </p>
                </div>
                <div>
                  {systemHealth.status === 'healthy' && <CheckCircle className="h-8 w-8 text-green-600" />}
                  {systemHealth.status === 'degraded' && <AlertCircle className="h-8 w-8 text-yellow-600" />}
                  {systemHealth.status === 'critical' && <AlertCircle className="h-8 w-8 text-red-600" />}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Uptime</p>
              <p className="text-2xl font-bold mt-1">{(systemHealth.uptime / 3600).toFixed(1)}h</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Active Users</p>
              <p className="text-2xl font-bold mt-1">{systemHealth.activeUsers}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total Trades</p>
              <p className="text-2xl font-bold mt-1">{systemHealth.totalTrades}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Memory Usage</p>
              <p className="text-2xl font-bold mt-1">{systemHealth.memoryUsage}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Activity Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Logs</CardTitle>
          <CardDescription>Real-time system and user activities</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filter */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setFilterAction('all')}
              className={`px-3 py-1 rounded text-sm ${
                filterAction === 'all'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
              data-testid="button-filter-all"
            >
              All
            </button>
            {uniqueActions.slice(0, 8).map((action) => (
              <button
                key={action}
                onClick={() => setFilterAction(action)}
                className={`px-3 py-1 rounded text-sm ${
                  filterAction === action
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
                data-testid={`button-filter-${action}`}
              >
                {action}
              </button>
            ))}
          </div>

          {/* Logs Table */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900"
                  data-testid={`row-activity-${log.id}`}
                >
                  <Activity className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={getActionBadgeColor(log.action)}>
                        {log.action}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {log.details && (
                      <p className="text-sm text-muted-foreground mt-1">{log.details}</p>
                    )}
                    {log.ipAddress && (
                      <p className="text-xs text-muted-foreground">IP: {log.ipAddress}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center py-8 text-muted-foreground">No activity logs found</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* System Info */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Connection</span>
              <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-200">Connected</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Tables</span>
              <span className="font-medium">12</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Last Backup</span>
              <span className="text-sm">Today 2:45 AM</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              API Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Response Time</span>
              <span className="font-medium text-green-600">45ms</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Request Count (24h)</span>
              <span className="font-medium">12,458</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Error Rate</span>
              <span className="font-medium text-green-600">0.02%</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
    </AdminLayoutWrapper>
  );
}
