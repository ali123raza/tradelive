import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Moon, Sun, LogOut, MessageCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation as useWouterLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  createdAt: string;
}

interface SystemConfig {
  siteName?: string;
  logoUrl?: string;
  headerColor?: string;
}

export default function TopBar() {
  const [isDark, setIsDark] = useState(true);
  const [config, setConfig] = useState<SystemConfig>({
    siteName: 'TradeLive',
    logoUrl: '',
    headerColor: '#000000',
  });
  const { logout } = useAuth();
  const [, setLocation] = useWouterLocation();
  const [location] = useWouterLocation();
  
  // Pages that should NOT show logo (show only TL)
  const hideLogoPages = ['/dashboard', '/', '/landing', '/login', '/signup'];
  const shouldHideLogo = hideLogoPages.includes(location);

  useEffect(() => {
    // Get saved theme preference or default to dark
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const isDarkMode = savedTheme === 'dark';
    setIsDark(isDarkMode);
    document.documentElement.classList.toggle('dark', isDarkMode);

    // Fetch system config and set logo
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/system-config');
        if (res.ok) {
          const data = await res.json();
          setConfig({ ...data, logoUrl: 'https://i.ibb.co/qL6YYr4F/favicon.png' });
        } else {
          setConfig(prev => ({ ...prev, logoUrl: 'https://i.ibb.co/qL6YYr4F/favicon.png' }));
        }
      } catch (error) {
        console.error('Failed to load system config');
        setConfig(prev => ({ ...prev, logoUrl: 'https://i.ibb.co/qL6YYr4F/favicon.png' }));
      }
    };
    fetchConfig();
  }, []);

  const toggleTheme = () => {
    const newTheme = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', !isDark);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setLocation('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Fetch unread notifications count
  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-card-border px-4 h-14 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {config.logoUrl && (
          <img src={config.logoUrl} alt="Logo" className="h-8 w-8 rounded" />
        )}
        <span className="text-xl font-bold" data-testid="text-site-name">
          {config.siteName}
        </span>
      </div>
      
      <div className="flex items-center gap-2">
        <Button size="icon" variant="ghost" onClick={toggleTheme} data-testid="button-theme-toggle">
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>
        <Button size="icon" variant="ghost" onClick={() => setLocation('/support')} data-testid="button-support">
          <svg xmlns="http://www.w3.org/2000/svg" version="1.1" xmlnsXlink="http://www.w3.org/1999/xlink" width="20" height="20" viewBox="0 0 64 64" style={{ backgroundImage: "new 0 0 512 512" } as any}>
            <g>
              <g fill={isDark ? "#ffffff" : "#000000"}>
                <path 
                  d="M57 35h1a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-1V35zM7 50H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3h1v15zM32.02 3.665c-9.544-.327-18.83 5.75-23.139 14.28a3.021 3.021 0 0 0 1.913 4.304l.005.001a2.99 2.99 0 0 0 3.434-1.552c3.274-6.58 10.394-11.264 17.741-11.034a19.886 19.886 0 0 1 17.78 11.028 2.992 2.992 0 0 0 3.433 1.548 3.005 3.005 0 0 0 1.952-4.23A25.877 25.877 0 0 0 32.021 3.665z" 
                  fill={isDark ? "#ffffff" : "#000000"}
                />
                <rect width="10" height="4" x="27" y="57" rx="2" fill={isDark ? "#ffffff" : "#000000"} />
                <path 
                  d="M30.332 23.111a13.794 13.794 0 0 0-9.296 21.929.057.057 0 0 1 .01.056l-2.087 5.736a1 1 0 0 0 1.334 1.26l6.217-2.661a13.812 13.812 0 1 0 3.822-26.32z" 
                  fill={isDark ? "#ffffff" : "#000000"}
                />
              </g>
              <path 
                fill={isDark ? "#ffffff" : "#000000"}
                d="M42.541 26.292a14.803 14.803 0 0 0-22.605 18.929l-1.916 5.27a2 2 0 0 0 2.667 2.52l5.824-2.492a14.809 14.809 0 0 0 16.03-24.227zm2.295 12.059a12.802 12.802 0 0 1-17.92 10.167.995.995 0 0 0-.8-.006l-6.218 2.662 2.076-5.707a1.112 1.112 0 0 0-.136-1.024 12.806 12.806 0 1 1 22.998-6.092zM40 38H24a1 1 0 0 1 0-2h16a1 1 0 0 1 0 2zm0 4H24a1 1 0 0 1 0-2h16a1 1 0 0 1 0 2zm0-8H24a1 1 0 0 1 0-2h16a1 1 0 0 1 0 2zm18 0h-.184a2.994 2.994 0 0 0-1.923-1.85v-3.127a23.736 23.736 0 0 0-.947-6.582 4.023 4.023 0 0 0 1.146-1.467 3.948 3.948 0 0 0-.058-3.411A26.727 26.727 0 0 0 32.037 2.665c-9.725-.34-19.402 5.632-24.048 14.83a4.043 4.043 0 0 0-.082 3.5 3.973 3.973 0 0 0 1.184 1.49 23.49 23.49 0 0 0-.984 6.833v2.833A2.994 2.994 0 0 0 6.184 34H6a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h.184A2.995 2.995 0 0 0 9 53h2a3.003 3.003 0 0 0 3-3V35a3.003 3.003 0 0 0-3-3h-.893v-2.691a21.565 21.565 0 0 1 .822-6.025 4.005 4.005 0 0 0 4.199-2.14c3.174-6.38 10.098-10.683 16.846-10.48a18.795 18.795 0 0 1 16.885 10.475 3.998 3.998 0 0 0 4.247 2.126 21.775 21.775 0 0 1 .787 5.758V32H53a3.003 3.003 0 0 0-3 3v15a2.999 2.999 0 0 0 2.911 2.991A6.004 6.004 0 0 1 47 58h-9.184A2.995 2.995 0 0 0 35 56h-6a3 3 0 0 0 0 6h6a2.995 2.995 0 0 0 2.816-2H47a8.007 8.007 0 0 0 7.93-7H55a2.995 2.995 0 0 0 2.816-2H58a4 4 0 0 0 4-4v-9a4 4 0 0 0-4-4zM35 60h-6a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2zM4 47v-9a2.003 2.003 0 0 1 2-2v13a2.003 2.003 0 0 1-2-2zm8-12v15a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V35a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1zm38.648-14.756a20.814 20.814 0 0 0-37.311.009 2.001 2.001 0 0 1-3.607-.081 2.048 2.048 0 0 1 .044-1.775C14.028 10 23.122 4.357 32.024 4.665a24.74 24.74 0 0 1 22.221 13.792 1.955 1.955 0 0 1 .026 1.69 2.021 2.021 0 0 1-1.335 1.125 1.999 1.999 0 0 1-2.288-1.028zM55 51h-2a1 1 0 0 1-1-1V35a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1zm5-4a2.003 2.003 0 0 1-2 2V36a2.003 2.003 0 0 1 2 2z" 
                opacity="1"
              />
            </g>
          </svg>
        </Button>


        <div className="relative">
          <Button size="icon" variant="ghost" onClick={() => setLocation('/notifications')} data-testid="button-notifications">
            <Bell className="w-5 h-5" />
          </Button>
          {unreadCount > 0 && (
            <div 
              className="absolute -bottom-1 -left-1 h-5 w-5 bg-red-500 rounded-full flex items-center justify-center text-xs font-bold text-white leading-none" 
              data-testid="badge-notification-count"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </div>
          )}
        </div>
        <Button size="icon" variant="ghost" onClick={handleLogout} data-testid="button-logout">
          <LogOut className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
