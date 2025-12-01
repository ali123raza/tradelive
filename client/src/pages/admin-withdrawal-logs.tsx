import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, DollarSign, ArrowDownLeft } from "lucide-react";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface WithdrawalLog {
  id: string;
  userId: string;
  amount: string;
  currency: string;
  method: string;
  destination: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
  completedAt?: string;
  username?: string;
  email?: string;
}

export default function AdminWithdrawalLogs() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');

  const { data: logs = [], isLoading } = useQuery<WithdrawalLog[]>({
    queryKey: ["/api/admin/withdrawals"],
    queryFn: async () => {
      const res = await fetch("/api/admin/withdrawals");
      if (!res.ok) throw new Error("Failed to fetch withdrawal logs");
      return res.json();
    },
  });

  const filteredLogs = logs.filter(l => statusFilter === 'all' || l.status === statusFilter);
  const completedCount = logs.filter(l => l.status === 'completed').length;
  const totalAmount = logs.filter(l => l.status === 'completed').reduce((sum, l) => sum + parseFloat(l.amount || '0'), 0);

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Withdrawal Logs</h1>
          <p className="text-muted-foreground">View all withdrawal transaction history</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed Withdrawals</p>
                  <p className="text-2xl font-bold mt-1">{completedCount}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Withdrawn</p>
                  <p className="text-2xl font-bold mt-1">${totalAmount.toFixed(2)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Transactions</p>
                  <p className="text-2xl font-bold mt-1">{logs.length}</p>
                </div>
                <ArrowDownLeft className="h-8 w-8 text-purple-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2">
          <Button 
            variant={statusFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('all')}
            data-testid="button-filter-all"
          >
            All
          </Button>
          <Button 
            variant={statusFilter === 'completed' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('completed')}
            data-testid="button-filter-completed"
          >
            Completed
          </Button>
          <Button 
            variant={statusFilter === 'pending' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('pending')}
            data-testid="button-filter-pending"
          >
            Pending
          </Button>
          <Button 
            variant={statusFilter === 'rejected' ? 'default' : 'outline'}
            onClick={() => setStatusFilter('rejected')}
            data-testid="button-filter-rejected"
          >
            Rejected
          </Button>
        </div>

        {/* Logs List */}
        <Card>
          <CardHeader>
            <CardTitle>Transaction History ({filteredLogs.length})</CardTitle>
            <CardDescription>
              {statusFilter === 'all' ? 'All withdrawals' : `Showing ${statusFilter} withdrawals`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isLoading ? (
                <p className="text-center py-8 text-muted-foreground">Loading logs...</p>
              ) : filteredLogs.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No withdrawal logs</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-3">Amount</th>
                        <th className="text-left py-2 px-3">Method</th>
                        <th className="text-left py-2 px-3">Destination</th>
                        <th className="text-left py-2 px-3">Status</th>
                        <th className="text-left py-2 px-3">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLogs.map(log => (
                        <tr key={log.id} className="border-b hover:bg-muted/50" data-testid={`row-log-${log.id}`}>
                          <td className="py-3 px-3 font-semibold">${parseFloat(log.amount).toFixed(2)} {log.currency}</td>
                          <td className="py-3 px-3 text-muted-foreground">{log.method}</td>
                          <td className="py-3 px-3 text-xs text-muted-foreground truncate max-w-xs">{log.destination}</td>
                          <td className="py-3 px-3">
                            {log.status === 'completed' && (
                              <Badge className="bg-green-600">
                                <CheckCircle className="w-3 h-3 mr-1" /> Completed
                              </Badge>
                            )}
                            {log.status === 'pending' && (
                              <Badge variant="outline">Pending</Badge>
                            )}
                            {log.status === 'rejected' && (
                              <Badge variant="destructive">
                                <XCircle className="w-3 h-3 mr-1" /> Rejected
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-3 text-xs text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
