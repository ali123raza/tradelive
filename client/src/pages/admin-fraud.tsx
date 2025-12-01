import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, Eye } from "lucide-react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface FraudFlag {
  id: string;
  userId: string;
  username: string;
  email: string;
  flagType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  reason: string;
  resolved: boolean;
  adminNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

export default function AdminFraud() {
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);

  const { data: fraudFlags = [] } = useQuery<FraudFlag[]>({
    queryKey: ["/api/admin/fraud-flags"],
    queryFn: async () => {
      const res = await fetch("/api/admin/fraud-flags");
      if (!res.ok) throw new Error("Failed to fetch fraud flags");
      return res.json();
    },
  });

  const { data: analysisData = null } = useQuery<any>({
    queryKey: ["/api/admin/fraud-detection/analyze", selectedUser],
    enabled: !!selectedUser && showAnalysis,
    queryFn: async () => {
      const res = await fetch(`/api/admin/fraud-detection/analyze/${selectedUser}`);
      if (!res.ok) throw new Error("Failed to analyze user");
      return res.json();
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ flagId, adminNotes }: { flagId: string; adminNotes: string }) => {
      return apiRequest('PATCH', `/api/admin/fraud-flags/${flagId}/resolve`, { adminNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/fraud-flags"] });
    },
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default: return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'high_win_rate': 'High Win Rate',
      'rapid_trades': 'Rapid Trading',
      'unusual_amounts': 'Unusual Amounts',
      'multiple_accounts': 'Multiple Accounts',
      'payment_abuse': 'Payment Abuse',
      'suspicious_pattern': 'Suspicious Pattern',
    };
    return labels[type] || type;
  };

  const unresolved = fraudFlags.filter((f) => !f.resolved);
  const resolved = fraudFlags.filter((f) => f.resolved);

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Fraud Detection</h1>
          <p className="text-muted-foreground">Monitor and manage suspicious trading patterns</p>
        </div>

      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Unresolved Flags</p>
            <p className="text-2xl font-bold mt-1 text-orange-600">{unresolved.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Critical</p>
            <p className="text-2xl font-bold mt-1 text-red-600">
              {unresolved.filter((f) => f.severity === 'critical').length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">High Risk</p>
            <p className="text-2xl font-bold mt-1 text-red-500">
              {unresolved.filter((f) => f.severity === 'high').length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Resolved</p>
            <p className="text-2xl font-bold mt-1 text-green-600">{resolved.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Unresolved Flags */}
      <Card>
        <CardHeader>
          <CardTitle>Active Fraud Alerts</CardTitle>
          <CardDescription>Unresolved fraud flags requiring attention</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {unresolved.length > 0 ? (
            unresolved.map((flag) => (
              <div
                key={flag.id}
                className="flex items-start gap-3 p-3 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900"
                data-testid={`row-fraud-${flag.id}`}
              >
                <AlertTriangle className="h-5 w-5 mt-1 flex-shrink-0 text-orange-600" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{flag.username}</span>
                    <Badge className={getSeverityColor(flag.severity)}>
                      {flag.severity.toUpperCase()}
                    </Badge>
                    <Badge variant="outline">{getTypeLabel(flag.flagType)}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{flag.reason}</p>
                  <p className="text-xs text-muted-foreground mt-1">{flag.email}</p>
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedUser(flag.userId);
                        setShowAnalysis(true);
                      }}
                      data-testid={`button-analyze-${flag.id}`}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Analyze
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => resolveMutation.mutate({ flagId: flag.id, adminNotes: 'Reviewed and cleared' })}
                      data-testid={`button-resolve-${flag.id}`}
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Resolve
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="text-center py-8 text-muted-foreground">No active fraud alerts</p>
          )}
        </CardContent>
      </Card>

      {/* Fraud Analysis */}
      {showAnalysis && analysisData && (
        <Card>
          <CardHeader>
            <CardTitle>Fraud Analysis: {analysisData.username}</CardTitle>
            <CardDescription>Suspicious pattern detection</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Risk Level</p>
                <Badge
                  className={
                    analysisData.riskLevel === 'critical'
                      ? 'bg-red-100 text-red-800 dark:bg-red-900'
                      : analysisData.riskLevel === 'high'
                        ? 'bg-orange-100 text-orange-800 dark:bg-orange-900'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900'
                  }
                >
                  {analysisData.riskLevel?.toUpperCase()}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Account Activity</p>
                <p className="font-medium">
                  {analysisData.tradeCount} trades, {analysisData.depositCount} deposits, {analysisData.withdrawalCount} withdrawals
                </p>
              </div>
            </div>

            {analysisData.patterns.length > 0 ? (
              <div className="space-y-2">
                <p className="font-medium">Detected Patterns:</p>
                {analysisData.patterns.map((pattern: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 p-2 border rounded bg-slate-50 dark:bg-slate-900">
                    <Badge className={getSeverityColor(pattern.severity)}>{pattern.severity}</Badge>
                    <span className="font-medium">{pattern.type}</span>
                    <span className="text-muted-foreground">{pattern.value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No suspicious patterns detected</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Resolved Flags */}
      {resolved.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Resolved Alerts</CardTitle>
            <CardDescription>{resolved.length} resolved fraud flags</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[300px] overflow-y-auto">
            {resolved.map((flag) => (
              <div
                key={flag.id}
                className="flex items-center gap-3 p-2 border rounded text-muted-foreground text-sm"
                data-testid={`row-resolved-${flag.id}`}
              >
                <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                <span>{flag.username}</span>
                <span>-</span>
                <span>{getTypeLabel(flag.flagType)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
    </AdminLayoutWrapper>
  );
}
