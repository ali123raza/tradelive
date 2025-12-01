import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  BarChart3,
  Package,
  Wallet,
  FileText,
  Settings,
  LogOut,
  MessageSquare,
  Send,
  ChevronDown,
  Gift,
  CheckCircle,
  Clock,
  Database,
  Menu,
  X
} from "lucide-react";

interface MenuItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
}

interface MenuSection {
  section: string;
  items: (MenuItem & { subcategories?: MenuItem[] })[];
}

const menuItems: MenuSection[] = [
  { section: "Menu", items: [
    { label: "Dashboard", icon: BarChart3, path: "/admin" },
    { 
      label: "Manage Users", 
      icon: Users, 
      path: "/admin/users",
      subcategories: [
        { label: "Active Users", icon: CheckCircle, path: "/admin/users?status=active" },
        { label: "Banned Users", icon: Users, path: "/admin/users?status=banned" },
      ]
    },
    { label: "Manage Coins", icon: Package, path: "/admin/config" },
    { 
      label: "Referral", 
      icon: Gift, 
      path: "/admin/referral-settings",
      subcategories: [
        { label: "Referral Settings", icon: Settings, path: "/admin/referral-settings" },
        { label: "Referral Analytics", icon: BarChart3, path: "/admin/referral-analytics" },
        { label: "Deposit Bonus Presets", icon: Gift, path: "/admin/deposit-presets" },
      ]
    },
    { 
      label: "KYC Verification", 
      icon: CheckCircle, 
      path: "/admin/kyc",
      subcategories: [
        { label: "Pending KYC", icon: Clock, path: "/admin/kyc?status=pending" },
        { label: "Approved KYC", icon: CheckCircle, path: "/admin/kyc?status=approved" },
        { label: "Rejected KYC", icon: Users, path: "/admin/kyc?status=rejected" },
      ]
    },
  ]},
  { section: "Deposit", items: [
    { label: "Deposit Requests", icon: Wallet, path: "/admin/deposits" },
    { label: "Deposit Methods", icon: Settings, path: "/admin/deposit-methods" },
  ]},
  { section: "Withdraw", items: [
    { label: "Withdrawal Requests", icon: Wallet, path: "/admin/withdrawals" },
    { label: "Withdrawal Methods", icon: Settings, path: "/admin/withdrawal-methods" },
  ]},
  { section: "Transactions", items: [
    { label: "Deposit Logs", icon: FileText, path: "/admin/deposit-logs" },
    { label: "Withdrawal Logs", icon: FileText, path: "/admin/withdrawal-logs" },
    { label: "Trades", icon: Send, path: "/admin/trades" },
  ]},
  { section: "System Management", items: [
    { label: "System Activity", icon: Package, path: "/admin/system" },
    { label: "System Monitoring", icon: Settings, path: "/admin/system-management" },
  ]},
  { section: "Backup & Restore", items: [
    { label: "Backup & Restore", icon: Database, path: "/admin/backup-restore" },
  ]},
  { section: "Others", items: [
    { label: "Transfer Logs", icon: FileText, path: "/admin/activity-logs" },
    { label: "Site Settings", icon: Settings, path: "/admin/settings" },
    { 
      label: "Help & Support Setup", 
      icon: MessageSquare, 
      path: "/admin/communications",
      subcategories: [
        { label: "Send Notifications", icon: MessageSquare, path: "/admin/send-notifications" },
        { label: "Support Configuration", icon: Settings, path: "/admin/support-config" },
      ]
    },
  ]},
];

export function AdminLayoutWrapper({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setLocation('/login');
  };

  const toggleExpand = (itemLabel: string) => {
    setExpandedItems(prev => 
      prev.includes(itemLabel) 
        ? prev.filter(i => i !== itemLabel)
        : [...prev, itemLabel]
    );
  };

  const handleNavClick = (path: string) => {
    setLocation(path);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-background flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b bg-muted/50">
        <h2 className="text-lg font-bold">Admin Panel</h2>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          data-testid="button-mobile-menu-toggle"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'block' : 'hidden'} md:block md:w-56 w-full md:bg-muted/50 bg-muted/50 border-b md:border-b-0 md:border-r overflow-y-auto`}>
        <div className="p-4 border-b">
          <h2 className="text-lg font-bold text-foreground">Menu</h2>
        </div>

        <div className="p-4 space-y-6">
          {menuItems.map((section, idx) => (
            <div key={idx}>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase mb-2">{section.section}</h3>
              <div className="space-y-1">
                {section.items.map((item, itemIdx) => (
                  <div key={itemIdx}>
                    <div className="flex items-center">
                      {item.subcategories ? (
                        <>
                          <Button
                            variant="ghost"
                            className="flex-1 justify-start gap-2 text-sm h-9"
                            onClick={() => toggleExpand(item.label)}
                            data-testid={`button-menu-${item.label.toLowerCase().replace(/ /g, '-')}`}
                          >
                            <item.icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Button>
                          <button
                            onClick={() => toggleExpand(item.label)}
                            className="p-1 hover:bg-accent rounded mr-1"
                            data-testid={`button-expand-${item.label.toLowerCase().replace(/ /g, '-')}`}
                          >
                            <ChevronDown 
                              className={`h-4 w-4 transition-transform ${
                                expandedItems.includes(item.label) ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          className="w-full justify-start gap-2 text-sm h-9"
                          onClick={() => handleNavClick(item.path)}
                          data-testid={`button-menu-${item.label.toLowerCase().replace(/ /g, '-')}`}
                        >
                          <item.icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Button>
                      )}
                    </div>
                    
                    {/* Subcategories */}
                    {item.subcategories && expandedItems.includes(item.label) && (
                      <div className="ml-6 mt-1 space-y-1 border-l border-muted-foreground/30 pl-3">
                        {item.subcategories.map((sub, subIdx) => (
                          <Button
                            key={subIdx}
                            variant="ghost"
                            className="w-full justify-start gap-2 text-xs h-8"
                            onClick={() => handleNavClick(sub.path)}
                            data-testid={`button-menu-${sub.label.toLowerCase().replace(/ /g, '-')}`}
                          >
                            <sub.icon className="h-3 w-3" />
                            <span>{sub.label}</span>
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Logout Button */}
          <div className="pt-4 border-t">
            <Button
              variant="ghost"
              className="w-full justify-start gap-2 text-sm h-9 text-destructive hover:text-destructive"
              onClick={handleLogout}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 md:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
