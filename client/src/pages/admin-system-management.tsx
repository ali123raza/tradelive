import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Database, RefreshCw, Server, AlertCircle, Download, Upload } from 'lucide-react';
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface HealthStatus {
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  apiResponseTime: number;
  dbConnected: boolean;
  errorRate: number;
}

interface DatabaseStats {
  totalUsers: number;
  totalTrades: number;
  totalDeposits: number;
  totalWithdrawals: number;
  databaseSize: string;
  lastBackup: string;
}

interface ErrorStats {
  totalErrors: number;
  errorRate: number;
  errors24h: number;
  topErrors: Array<{ message: string; count: number }>;
}

export default function AdminSystemManagement() {
  const { toast } = useToast();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [dbStats, setDbStats] = useState<DatabaseStats | null>(null);
  const [errorStats, setErrorStats] = useState<ErrorStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [backupInProgress, setBackupInProgress] = useState(false);
  const [restoreInProgress, setRestoreInProgress] = useState(false);

  useEffect(() => {
    fetchSystemStatus();
    const interval = setInterval(fetchSystemStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchSystemStatus = async () => {
    try {
      const [healthRes, statsRes, errorRes] = await Promise.all([
        fetch('/api/admin/system/health'),
        fetch('/api/admin/system/stats'),
        fetch('/api/admin/system/errors'),
      ]);

      if (healthRes.ok) setHealth(await healthRes.json());
      if (statsRes.ok) setDbStats(await statsRes.json());
      if (errorRes.ok) setErrorStats(await errorRes.json());
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    }
  };

  const handleBackup = async () => {
    setBackupInProgress(true);
    try {
      const res = await fetch('/api/admin/system/backup', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        toast({
          title: 'Backup Successful',
          description: `Backup created: ${data.filename}`,
        });
        await fetchSystemStatus();
      } else {
        throw new Error('Backup failed');
      }
    } catch (error: any) {
      toast({
        title: 'Backup Failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setBackupInProgress(false);
    }
  };

  const handleRestore = async () => {
    if (!confirm('Are you sure? This will restore the database to the last backup.')) return;
    
    setRestoreInProgress(true);
    try {
      const res = await fetch('/api/admin/system/restore', { method: 'POST' });
      if (res.ok) {
        toast({
          title: 'Restore Successful',
          description: 'Database restored from backup',
        });
        await fetchSystemStatus();
      } else {
        throw new Error('Restore failed');
      }
    } catch (error: any) {
      toast({
        title: 'Restore Failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setRestoreInProgress(false);
    }
  };

  const handleDatabaseOptimization = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/system/optimize', { method: 'POST' });
      if (res.ok) {
        toast({
          title: 'Optimization Complete',
          description: 'Database has been optimized',
        });
        await fetchSystemStatus();
      }
    } catch (error: any) {
      toast({
        title: 'Optimization Failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClearErrors = async () => {
    if (!confirm('Clear all error logs?')) return;
    
    try {
      const res = await fetch('/api/admin/system/errors', { method: 'DELETE' });
      if (res.ok) {
        toast({
          title: 'Errors Cleared',
          description: 'All error logs have been cleared',
        });
        await fetchSystemStatus();
      }
    } catch (error: any) {
      toast({
        title: 'Failed',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getHealthColor = (status?: string) => {
    if (!status) return 'bg-muted';
    if (status === 'healthy') return 'bg-green-100 dark:bg-green-900';
    if (status === 'warning') return 'bg-yellow-100 dark:bg-yellow-900';
    return 'bg-red-100 dark:bg-red-900';
  };

  const getHealthTextColor = (status?: string) => {
    if (!status) return 'text-muted-foreground';
    if (status === 'healthy') return 'text-green-700 dark:text-green-300';
    if (status === 'warning') return 'text-yellow-700 dark:text-yellow-300';
    return 'text-red-700 dark:text-red-300';
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">System Management</h1>
        <p className="text-sm text-muted-foreground">Monitor and maintain platform health</p>
      </div>

      {/* Health Status */}
      <Card className={`p-6 ${getHealthColor(health?.status)}`}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className={`text-lg font-semibold ${getHealthTextColor(health?.status)} flex items-center gap-2`}>
              <Server className="w-5 h-5" />
              System Health
            </h2>
          </div>
          <Badge className={health?.status === 'healthy' ? 'bg-green-600' : health?.status === 'warning' ? 'bg-yellow-600' : 'bg-red-600'}>
            {health?.status?.toUpperCase() || 'CHECKING'}
          </Badge>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Uptime</p>
            <p className="font-semibold">{health?.uptime ? Math.floor(health.uptime / 3600) : 0}h</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">API Response</p>
            <p className="font-semibold">{health?.apiResponseTime || 0}ms</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Database</p>
            <p className="font-semibold">{health?.dbConnected ? '🟢 Connected' : '🔴 Offline'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Error Rate</p>
            <p className="font-semibold">{health?.errorRate || 0}%</p>
          </div>
        </div>
      </Card>

      {/* Database Statistics */}
      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Database Statistics</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Total Users</p>
            <p className="text-2xl font-bold">{dbStats?.totalUsers || 0}</p>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Total Trades</p>
            <p className="text-2xl font-bold">{dbStats?.totalTrades || 0}</p>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Deposits</p>
            <p className="text-2xl font-bold">{dbStats?.totalDeposits || 0}</p>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Withdrawals</p>
            <p className="text-2xl font-bold">{dbStats?.totalWithdrawals || 0}</p>
          </div>
          <div className="p-4 bg-muted rounded-lg md:col-span-2">
            <p className="text-xs text-muted-foreground mb-1">Database Size</p>
            <p className="text-2xl font-bold">{dbStats?.databaseSize || 'Unknown'}</p>
          </div>
        </div>

        <Button 
          onClick={handleDatabaseOptimization} 
          disabled={loading}
          className="w-full"
          variant="outline"
          data-testid="button-optimize-db"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          {loading ? 'Optimizing...' : 'Optimize Database'}
        </Button>
      </Card>

      {/* Error Tracking */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Error Tracking</h2>
          </div>
          <Button 
            onClick={handleClearErrors}
            variant="outline"
            size="sm"
            data-testid="button-clear-errors"
          >
            Clear Logs
          </Button>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Total Errors</p>
            <p className="text-2xl font-bold">{errorStats?.totalErrors || 0}</p>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Error Rate</p>
            <p className="text-2xl font-bold">{errorStats?.errorRate || 0}%</p>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Last 24h</p>
            <p className="text-2xl font-bold">{errorStats?.errors24h || 0}</p>
          </div>
        </div>

        {errorStats?.topErrors && errorStats.topErrors.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-3">Top Errors</p>
            <div className="space-y-2">
              {errorStats.topErrors.map((error, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-muted rounded">
                  <span className="text-sm text-muted-foreground">{error.message}</span>
                  <Badge variant="outline">{error.count}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Auto-refresh Info */}
      <div className="text-xs text-muted-foreground p-4 bg-muted rounded-lg">
        <p>System status auto-refreshes every 30 seconds</p>
      </div>
    </div>
    </AdminLayoutWrapper>
  );
}
