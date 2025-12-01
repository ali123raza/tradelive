import { LayoutDashboard, Users, Activity, Settings, LogOut, BarChart3, TrendingUp, DollarSign, FileText, AlertTriangle, MessageSquare, CreditCard, Server, Mail } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: "Dashboard",
    items: [
      { path: "/admin", label: "Overview", icon: LayoutDashboard },
    ]
  },
  {
    title: "User Management",
    items: [
      { path: "/admin/users", label: "Users", icon: Users },
      { path: "/admin/kyc", label: "KYC Verification", icon: Users },
    ]
  },
  {
    title: "Financial",
    items: [
      { path: "/admin/deposits", label: "Deposits & Withdrawals", icon: DollarSign },
      { path: "/admin/financial", label: "Financial Management", icon: CreditCard },
    ]
  },
  {
    title: "Analytics & Monitoring",
    items: [
      { path: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { path: "/admin/trades", label: "Trades", icon: TrendingUp },
      { path: "/admin/activity-logs", label: "Activity Logs", icon: Activity },
      { path: "/admin/fraud", label: "Fraud Detection", icon: AlertTriangle },
      { path: "/admin/reports", label: "Reports & Exports", icon: FileText },
    ]
  },
  {
    title: "Communications",
    items: [
      { path: "/admin/communications", label: "Notifications & Messages", icon: MessageSquare },
      { path: "/admin/smtp-config", label: "Email Configuration", icon: Mail },
    ]
  },
  {
    title: "System & Configuration",
    items: [
      { path: "/admin/system-management", label: "System Health & Backups", icon: Server },
      { path: "/admin/settings", label: "Platform Settings", icon: Settings },
      { path: "/admin/config", label: "Trading Configuration", icon: Settings },
      { path: "/admin/system", label: "System Config", icon: Settings },
    ]
  },
];

export default function AdminSidebar() {
  const [location, setLocation] = useLocation();

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
      window.location.href = '/login';
    }
  };

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col h-screen overflow-y-auto">
      {/* Header */}
      <div className="p-6 border-b border-sidebar-border sticky top-0 bg-sidebar z-10">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">CT</span>
          </div>
          <h2 className="font-bold text-lg text-sidebar-foreground">Admin Panel</h2>
        </div>
        <p className="text-xs text-muted-foreground">Platform Management</p>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 p-4 space-y-6">
        {navSections.map((section) => (
          <div key={section.title}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 mb-3">
              {section.title}
            </h3>
            <div className="space-y-2">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                
                return (
                  <button
                    key={item.path}
                    onClick={() => setLocation(item.path)}
                    data-testid={`nav-admin-${item.label.toLowerCase()}`}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-md transition-all text-sm font-medium ${
                      isActive 
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm' 
                        : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border mt-auto sticky bottom-0 bg-sidebar">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent/50"
          data-testid="button-admin-logout"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-3" />
          Exit Admin
        </Button>
      </div>
    </aside>
  );
}
