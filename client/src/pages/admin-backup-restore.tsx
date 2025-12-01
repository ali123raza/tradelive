import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Upload, Database, ToggleLeft, ToggleRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

export default function AdminBackupRestore() {
  const { toast } = useToast();
  const [backupInProgress, setBackupInProgress] = useState(false);
  const [restoreInProgress, setRestoreInProgress] = useState(false);
  const [lastBackup, setLastBackup] = useState("2025-11-24");
  const [isAutomatic, setIsAutomatic] = useState(true);

  const handleBackup = async () => {
    setBackupInProgress(true);
    try {
      // Simulate backup
      await new Promise(resolve => setTimeout(resolve, 2000));
      setLastBackup(new Date().toISOString().split('T')[0]);
      toast({ title: "Success", description: "Database backup created successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to create backup", variant: "destructive" });
    } finally {
      setBackupInProgress(false);
    }
  };

  const handleRestore = async () => {
    setRestoreInProgress(true);
    try {
      // Simulate restore
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast({ title: "Success", description: "Database restored successfully" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to restore database", variant: "destructive" });
    } finally {
      setRestoreInProgress(false);
    }
  };

  const handleToggleBackupMode = async (enabled: boolean) => {
    try {
      setIsAutomatic(enabled);
      toast({
        title: "Success",
        description: `Backup mode changed to ${enabled ? "Automatic" : "Manual"}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update backup mode",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Backup & Restore</h1>
          <p className="text-muted-foreground">Manage database backups and restore points</p>
        </div>

        {/* Database Backup */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Download className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Create Backup</h2>
          </div>
          
          <p className="text-sm text-muted-foreground mb-4">Create an automated backup of the entire database</p>
          <Button 
            onClick={handleBackup} 
            disabled={backupInProgress}
            className="w-full"
            data-testid="button-create-backup"
          >
            <Download className="w-4 h-4 mr-2" />
            {backupInProgress ? 'Creating Backup...' : 'Create Backup'}
          </Button>
        </Card>

        {/* Restore from Backup */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Upload className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Restore from Backup</h2>
          </div>
          
          <div className="p-4 bg-muted rounded-lg mb-4">
            <p className="text-sm text-muted-foreground mb-1">Last Backup</p>
            <p className="text-lg font-semibold">{lastBackup}</p>
          </div>

          <Button 
            onClick={handleRestore} 
            disabled={restoreInProgress}
            variant="destructive"
            className="w-full"
            data-testid="button-restore-backup"
          >
            <Upload className="w-4 h-4 mr-2" />
            {restoreInProgress ? 'Restoring...' : 'Restore Backup'}
          </Button>
        </Card>

        {/* Backup Information */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Backup Information</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <p className="text-sm font-medium">Backup Mode</p>
                <p className="text-xs text-muted-foreground">{isAutomatic ? "Automatic backups enabled" : "Manual backups only"}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleToggleBackupMode(!isAutomatic)}
                data-testid="button-toggle-backup-mode"
                className="flex items-center gap-2"
              >
                {isAutomatic ? (
                  <>
                    <ToggleRight className="w-4 h-4" />
                    Auto
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-4 h-4" />
                    Manual
                  </>
                )}
              </Button>
            </div>

            {isAutomatic && (
              <>
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Backup Frequency</p>
                    <p className="text-xs text-muted-foreground">Daily at 2:00 AM</p>
                  </div>
                  <Badge variant="outline">Daily</Badge>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Retention Period</p>
                    <p className="text-xs text-muted-foreground">30 days</p>
                  </div>
                  <Badge variant="outline">30 Days</Badge>
                </div>
              </>
            )}

            {!isAutomatic && (
              <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-100">Manual Mode Active</p>
                  <p className="text-xs text-amber-800 dark:text-amber-200">Click "Create Backup" button above to create backups manually</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Warning */}
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
          <p className="text-sm text-destructive">
            <strong>Warning:</strong> Restoring from backup will overwrite all current data. This action cannot be undone.
          </p>
        </div>
      </div>
    </AdminLayoutWrapper>
  );
}
