import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, FileText } from "lucide-react";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface PlatformStats {
  totalUsers: number;
  totalTrades: number;
  totalDeposits: number;
  activeUsers: number;
  kycVerified: number;
}

export default function AdminReports() {
  const { data: stats } = useQuery<PlatformStats>({
    queryKey: ["/api/admin/reports/platform-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/reports/platform-stats");
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });

  const downloadTradesCSV = async () => {
    const res = await fetch("/api/admin/reports/trades-export");
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trades-export.csv";
    a.click();
  };

  const downloadUsersCSV = async () => {
    const res = await fetch("/api/admin/reports/users-export");
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "users-export.csv";
    a.click();
  };

  const chartData = [
    { name: "Total Users", value: stats?.totalUsers || 0 },
    { name: "Active Users", value: stats?.activeUsers || 0 },
    { name: "KYC Verified", value: stats?.kycVerified || 0 },
  ];

  const tradeData = [
    { name: "Total Trades", value: stats?.totalTrades || 0 },
  ];

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b"];

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Reports & Analytics</h1>
          <p className="text-muted-foreground">View platform statistics and export data</p>
        </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Users</p>
            <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active Users</p>
            <p className="text-2xl font-bold">{stats?.activeUsers || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">KYC Verified</p>
            <p className="text-2xl font-bold">{stats?.kycVerified || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Trades</p>
            <p className="text-2xl font-bold">{stats?.totalTrades || 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Deposits</p>
            <p className="text-2xl font-bold">${(stats?.totalDeposits || 0).toFixed(0)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>User Distribution</CardTitle>
            <CardDescription>Platform users breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>User Status Breakdown</CardTitle>
            <CardDescription>Account status distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: "Verified", value: stats?.kycVerified || 0 },
                    { name: "Pending", value: (stats?.totalUsers || 0) - (stats?.kycVerified || 0) },
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Data Export</CardTitle>
          <CardDescription>Download platform data in CSV format</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900">
            <div>
              <p className="font-semibold">Users Data</p>
              <p className="text-sm text-muted-foreground">Username, Email, Balance, KYC Status, Account Status</p>
            </div>
            <Button
              onClick={downloadUsersCSV}
              variant="outline"
              data-testid="button-export-users"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900">
            <div>
              <p className="font-semibold">Trades Data</p>
              <p className="text-sm text-muted-foreground">User, Asset, Direction, Amount, Prices, Status, Profit</p>
            </div>
            <Button
              onClick={downloadTradesCSV}
              variant="outline"
              data-testid="button-export-trades"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900">
            <div>
              <p className="font-semibold">Platform Report</p>
              <p className="text-sm text-muted-foreground">Daily/Weekly/Monthly statistics and key metrics</p>
            </div>
            <Button
              variant="outline"
              data-testid="button-export-report"
              disabled
            >
              <FileText className="h-4 w-4 mr-2" />
              PDF Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
    </AdminLayoutWrapper>
  );
}
