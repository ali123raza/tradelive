import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Filter, MoreVertical, AlertCircle, Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface Trade {
  id: string;
  userId: string;
  username?: string;
  asset: string;
  direction: 'up' | 'down';
  amount: number;
  entryPrice: number;
  exitPrice?: number;
  status: 'active' | 'won' | 'lost';
  profit?: number;
  duration: number;
  expiresAt: string;
  createdAt: string;
}

export default function AdminTrades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [filteredTrades, setFilteredTrades] = useState<Trade[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pairFilter, setPairFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [tradingPaused, setTradingPaused] = useState(false);
  const [pauseLoading, setPauseLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();
  
  const ITEMS_PER_PAGE = 20;

  useEffect(() => {
    fetchTrades();
    const interval = setInterval(fetchTrades, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchTrades = async () => {
    try {
      const res = await fetch('/api/trades');
      if (!res.ok) throw new Error('Failed to fetch trades');
      const data = await res.json();

      // Fetch usernames for each trade
      const usersRes = await fetch('/api/admin/users');
      const users = usersRes.ok ? await usersRes.json() : [];
      const userMap = new Map(users.map((u: any) => [u.id, u.username]));

      const enrichedTrades = data.map((trade: any) => ({
        ...trade,
        username: userMap.get(trade.userId) || 'Unknown User',
      }));

      setTrades(enrichedTrades);
      setFilteredTrades(enrichedTrades);
    } catch (error) {
      console.error('Failed to fetch trades:', error);
      toast({
        title: 'Error',
        description: 'Failed to load trades',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = trades;

    if (statusFilter !== 'all') {
      filtered = filtered.filter(t => t.status === statusFilter);
    }

    if (pairFilter !== 'all') {
      filtered = filtered.filter(t => t.asset === pairFilter);
    }

    if (searchQuery) {
      filtered = filtered.filter(t =>
        t.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.asset.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredTrades(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  }, [searchQuery, statusFilter, pairFilter, trades]);

  const handleCancelTrade = async (tradeId: string) => {
    try {
      const res = await fetch(`/api/trades/${tradeId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to cancel trade');
      
      toast({
        title: 'Success',
        description: 'Trade cancelled successfully',
      });
      fetchTrades();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to cancel trade',
        variant: 'destructive',
      });
    }
  };

  const handlePauseTrading = async () => {
    setPauseLoading(true);
    try {
      const endpoint = tradingPaused ? '/api/admin/trading/resume' : '/api/admin/trading/pause';
      const res = await fetch(endpoint, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to update trading status');
      
      setTradingPaused(!tradingPaused);
      toast({
        title: 'Success',
        description: tradingPaused ? 'Trading resumed' : 'Trading paused - users cannot place new trades',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update trading status',
        variant: 'destructive',
      });
    } finally {
      setPauseLoading(false);
    }
  };

  const uniquePairs = Array.from(new Set(trades.map(t => t.asset)));
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'won': return 'text-green-600';
      case 'lost': return 'text-red-600';
      case 'active': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredTrades.length / ITEMS_PER_PAGE);
  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIdx = startIdx + ITEMS_PER_PAGE;
  const paginatedTrades = filteredTrades.slice(startIdx, endIdx);

  if (loading) {
    return <div className="text-center py-12">Loading trades...</div>;
  }

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Trade Management</h1>
            <p className="text-muted-foreground">Monitor and manage all platform trades</p>
          </div>
        <Button
          onClick={handlePauseTrading}
          disabled={pauseLoading}
          variant={tradingPaused ? "default" : "destructive"}
          className="gap-2"
          data-testid="button-pause-resume-trading"
        >
          {tradingPaused ? (
            <>
              <Play className="h-4 w-4" />
              Resume Trading
            </>
          ) : (
            <>
              <Pause className="h-4 w-4" />
              Pause Trading
            </>
          )}
        </Button>
      </div>

      {tradingPaused && (
        <Card className="border-amber-500 bg-amber-50 dark:bg-amber-950">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              <div>
                <p className="font-semibold text-amber-900 dark:text-amber-50">Trading Paused</p>
                <p className="text-sm text-amber-800 dark:text-amber-100">Users cannot place new trades. Click Resume Trading to re-enable.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by username or pair..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-trade-search"
                />
              </div>
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-48" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="won">Won</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>

            <Select value={pairFilter} onValueChange={setPairFilter}>
              <SelectTrigger className="w-full md:w-48" data-testid="select-pair-filter">
                <SelectValue placeholder="Filter by pair" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Pairs</SelectItem>
                {uniquePairs.map(pair => (
                  <SelectItem key={pair} value={pair}>{pair}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Trades</p>
            <p className="text-2xl font-bold">{trades.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Active</p>
            <p className="text-2xl font-bold text-blue-600">{trades.filter(t => t.status === 'active').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Won</p>
            <p className="text-2xl font-bold text-green-600">{trades.filter(t => t.status === 'won').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Lost</p>
            <p className="text-2xl font-bold text-red-600">{trades.filter(t => t.status === 'lost').length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Trades Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Trades</CardTitle>
          <CardDescription>Showing {startIdx + 1}-{Math.min(endIdx, filteredTrades.length)} of {filteredTrades.length} trades (Page {currentPage} of {Math.max(1, totalPages)})</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">User</th>
                  <th className="text-left py-3 px-4">Pair</th>
                  <th className="text-left py-3 px-4">Direction</th>
                  <th className="text-right py-3 px-4">Amount</th>
                  <th className="text-right py-3 px-4">Entry Price</th>
                  <th className="text-left py-3 px-4">Status</th>
                  <th className="text-right py-3 px-4">Profit</th>
                  <th className="text-left py-3 px-4">Created</th>
                  <th className="text-center py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTrades.map((trade) => (
                  <tr key={trade.id} className="border-b hover:bg-slate-50 dark:hover:bg-slate-900" data-testid={`row-trade-${trade.id}`}>
                    <td className="py-3 px-4 font-medium">{trade.username}</td>
                    <td className="py-3 px-4">{trade.asset}</td>
                    <td className="py-3 px-4">
                      <span className={trade.direction === 'up' ? 'text-green-600' : 'text-red-600'}>
                        {trade.direction.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">${parseFloat(trade.amount.toString()).toFixed(2)}</td>
                    <td className="py-3 px-4 text-right">${parseFloat(trade.entryPrice.toString()).toFixed(8)}</td>
                    <td className="py-3 px-4">
                      <span className={`font-semibold ${getStatusColor(trade.status)}`}>
                        {trade.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={trade.profit && parseFloat(trade.profit.toString()) > 0 ? 'text-green-600' : 'text-red-600'}>
                        ${trade.profit ? parseFloat(trade.profit.toString()).toFixed(2) : '0.00'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {new Date(trade.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" data-testid={`button-menu-${trade.id}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleCancelTrade(trade.id)} data-testid={`action-cancel-${trade.id}`}>
                            Cancel Trade
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredTrades.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">No trades found matching your filters</div>
            )}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                {filteredTrades.length} total trades
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="flex items-center gap-2 px-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                      data-testid={`button-page-${page}`}
                      className="min-w-9"
                    >
                      {page}
                    </Button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  data-testid="button-next-page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </AdminLayoutWrapper>
  );
}
