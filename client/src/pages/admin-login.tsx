import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { Shield } from 'lucide-react';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // If already logged in, handle accordingly
  useEffect(() => {
    if (user) {
      if (user.isAdmin) {
        // Already admin, redirect to dashboard
        setLocation('/admin');
      } else {
        // Non-admin logged in, logout first
        fetch('/api/auth/logout', { 
          method: 'POST',
          credentials: 'include'
        }).then(() => {
          // Logout successful, user can now login as admin
        });
      }
    }
  }, [user, setLocation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await login(username, password);
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const userRes = await fetch('/api/auth/me', {
        credentials: 'include'
      });
      const userData = await userRes.json();
      
      if (!userData.isAdmin) {
        toast({
          title: 'Access Denied',
          description: 'Only administrators can access this page.',
          variant: 'destructive',
        });
        // Logout non-admin
        await fetch('/api/auth/logout', { 
          method: 'POST',
          credentials: 'include'
        });
        setLocation('/login');
        setLoading(false);
        return;
      }
      
      setLocation('/admin');
      
      toast({
        title: 'Welcome Admin!',
        description: 'You have successfully logged in.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Invalid credentials',
        variant: 'destructive',
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-8 border-destructive/20">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-lg bg-destructive flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-destructive-foreground" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Admin Portal</h1>
          <p className="text-sm text-muted-foreground">TradeLive Administration</p>
          <div className="mt-2">
            <span className="inline-block px-2 py-1 bg-destructive/10 text-destructive text-xs font-semibold rounded">
              ADMIN ONLY
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Admin Username</label>
            <Input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              data-testid="input-admin-username"
              placeholder="Enter admin username"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="input-admin-password"
              placeholder="Enter password"
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading} data-testid="button-admin-login">
            {loading ? 'Logging in...' : 'Admin Login'}
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t text-center">
          <p className="text-sm text-muted-foreground mb-3">Not an admin?</p>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setLocation('/login')}
            data-testid="button-user-login"
          >
            Go to User Login
          </Button>
        </div>
      </Card>
    </div>
  );
}
