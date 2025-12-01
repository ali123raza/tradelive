import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useWebSocket } from "@/lib/websocket";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArrowUp, ArrowDown, Activity } from "lucide-react";
import ActiveTradeCard from "@/components/ActiveTradeCard";
import type { CryptoPair } from "@shared/schema";

interface Trade {
  id: string;
  asset: string;
  direction: 'up' | 'down';
  amount: string;
  entryPrice: string;
  status: 'active' | 'won' | 'lost';
  expiresAt: string;
}

const TIMERS = [
  { label: "1m", value: 60 },
  { label: "5m", value: 300 },
  { label: "15m", value: 900 },
  { label: "30m", value: 1800 },
  { label: "1h", value: 3600 },
];

function TradingViewChart({ symbol, interval }: { symbol: string; interval: string }) {
  const intervalMap: Record<string, string> = {
    '1m': '1',
    '5m': '5',
    '15m': '15',
    '30m': '30',
    '1h': '60',
  };

  const tvInterval = intervalMap[interval] || '1';
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    setIframeKey(prev => prev + 1);
  }, [symbol, interval]);

  const params = new URLSearchParams({
    symbol,
    interval: tvInterval,
    theme: "dark",
    style: "1",
    locale: "en",
    toolbar_bg: "#1a1a1a",
    studies: "[]",
    enable_publishing: "false",
    allow_symbol_change: "true",
    withdateranges: "false",
    hide_side_toolbar: "false",
    allow_timezone_change: "false",
    details: "true",
    hotlist: "true",
    calendar: "true",
    show_popup_button_subscribe: "true",
    popup_width: "1000",
    popup_height: "650",
  });

  return (
    <iframe
      key={`tv-${symbol}-${interval}-${iframeKey}`}
      src={`https://www.tradingview.com/embed/widgetembed/?${params.toString()}`}
      style={{
        width: '100%',
        height: '100%',
        border: 'none',
        margin: 0,
        padding: 0,
      }}
      title={`TradingView Chart - ${symbol}`}
      data-testid={`iframe-tradingview-${symbol.replace(":", "-").toLowerCase()}`}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
    />
  );
}

export default function Trading() {
  const [location] = useLocation();
  const queryParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const initialPair = queryParams.get('pair') || "BTC/USDT";
  
  const [selectedAssetSymbol, setSelectedAssetSymbol] = useState(initialPair);
  const [amount, setAmount] = useState("");
  const [timer, setTimer] = useState("60");
  const [loading, setLoading] = useState(false);
  const [priceChange, setPriceChange] = useState(0);
  const [candleCountdown, setCandleCountdown] = useState<number>(0);
  const [selectedInterval, setSelectedInterval] = useState<'1m' | '5m' | '15m' | '30m' | '1h'>('1m');

  const { user } = useAuth();
  const { prices, priceHistory } = useWebSocket();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [tradingPaused, setTradingPaused] = useState(false);

  // Get current price - always updated when backend sends new prices (every 15 seconds)
  const currentPrice = prices[selectedAssetSymbol] || 0;

  const { data: cryptoPairs = [] } = useQuery<CryptoPair[]>({
    queryKey: ["/api/crypto-pairs"],
    queryFn: async () => {
      const res = await fetch("/api/crypto-pairs", { credentials: 'include' });
      if (!res.ok) throw new Error("Failed to fetch crypto pairs");
      return res.json();
    },
  });

  const { data: activeTrades = [] } = useQuery<Trade[]>({
    queryKey: ['/api/trades/active'],
    refetchInterval: 1000,
  });

  const { data: systemConfig } = useQuery({
    queryKey: ['/api/system-config'],
    queryFn: async () => {
      const res = await fetch('/api/system-config', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch system config');
      return res.json();
    },
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (systemConfig?.tradingPaused) {
      setTradingPaused(true);
      toast({
        title: 'Trading Paused',
        description: 'Platform trading has been paused by admin',
        variant: 'destructive',
      });
    } else {
      setTradingPaused(false);
    }
  }, [systemConfig?.tradingPaused, toast]);

  useEffect(() => {
    if (
      cryptoPairs.length > 0 &&
      !cryptoPairs.find((p) => p.symbol === selectedAssetSymbol)
    ) {
      setSelectedAssetSymbol(cryptoPairs[0].symbol);
    }
  }, [cryptoPairs, selectedAssetSymbol]);

  // Calculate price change percentage from history
  useEffect(() => {
    if (
      priceHistory[selectedAssetSymbol] &&
      priceHistory[selectedAssetSymbol].length >= 2
    ) {
      const history = priceHistory[selectedAssetSymbol];
      const oldPrice = history[0];
      const newPrice = history[history.length - 1];
      const change = ((newPrice - oldPrice) / oldPrice) * 100;
      setPriceChange(change);
    }
  }, [priceHistory, selectedAssetSymbol]);

  // Calculate candle countdown based on selected interval
  useEffect(() => {
    const calculateCountdown = () => {
      const intervalSeconds: Record<string, number> = {
        '1m': 60,
        '5m': 300,
        '15m': 900,
        '30m': 1800,
        '1h': 3600,
      };

      const intervalSec = intervalSeconds[selectedInterval];
      const now = Date.now();
      const secondsElapsed = Math.floor((now % (intervalSec * 1000)) / 1000);
      const secondsRemaining = intervalSec - secondsElapsed;
      setCandleCountdown(secondsRemaining);
    };

    calculateCountdown();
    const interval = setInterval(calculateCountdown, 1000);
    return () => clearInterval(interval);
  }, [selectedInterval]);

  const currentPair = cryptoPairs.find((p) => p.symbol === selectedAssetSymbol);
  const isUp = priceChange >= 0;
  const priceColor = isUp ? "text-green-500" : "text-red-500";

  const placeTradeMutation = useMutation({
    mutationFn: async (data: { direction: "up" | "down" }) => {
      const response = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({
          asset: selectedAssetSymbol,
          direction: data.direction,
          amount: parseFloat(amount),
          duration: parseInt(timer),
        }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Trade failed");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trades/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      setAmount("");
      toast({
        title: "Trade Placed!",
        description: `${timer}s trade on ${selectedAssetSymbol}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Trade Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleTrade = async (direction: "up" | "down") => {
    if (tradingPaused) {
      toast({
        title: "Trading Paused",
        description: "Admin has paused trading on the platform",
        variant: "destructive",
      });
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid trade amount",
        variant: "destructive",
      });
      return;
    }

    if (!user || parseFloat(user.balance) < parseFloat(amount)) {
      toast({
        title: "Insufficient Balance",
        description: `You need at least $${amount} to place this trade`,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    placeTradeMutation.mutate({ direction });
    setTimeout(() => setLoading(false), 1000);
  };

  const getTradingViewSymbol = () => {
    const baseSymbol = selectedAssetSymbol.split("/")[0];
    const symbolMap: Record<string, string> = {
      ALGO: "BINANCE:ALGOUSDT",
      ARB: "BINANCE:ARBUSDT",
      AVAX: "BINANCE:AVAXUSDT",
      BNB: "BINANCE:BNBUSDT",
      BTC: "BINANCE:BTCUSDT",
      BCH: "BINANCE:BCHUSDT",
      ADA: "BINANCE:ADAUSDT",
      LINK: "BINANCE:LINKUSDT",
      ATOM: "BINANCE:ATOMUSDT",
      CRO: "BINANCE:CROUSDT",
      DOGE: "BINANCE:DOGEUSDT",
      ETH: "BINANCE:ETHUSDT",
      ICP: "BINANCE:ICPUSDT",
      LTC: "BINANCE:LTCUSDT",
      NEAR: "BINANCE:NEARUSDT",
      OP: "BINANCE:OPUSDT",
      DOT: "BINANCE:DOTUSDT",
      XRP: "BINANCE:XRPUSDT",
      SHIB: "BINANCE:SHIBUSDT",
      SOL: "BINANCE:SOLUSDT",
      XLM: "BINANCE:XLMUSDT",
      TRX: "BINANCE:TRXUSDT",
      UNI: "BINANCE:UNIUSDT",
      VET: "BINANCE:VETUSDT",
    };
    return symbolMap[baseSymbol] || "BINANCE:BTCUSDT";
  };

  const getTradingViewUrl = () => {
    const symbol = getTradingViewSymbol();
    
    // Map interval names to TradingView interval codes
    const intervalMap: Record<string, string> = {
      '1m': '1',
      '5m': '5',
      '15m': '15',
      '30m': '30',
      '1h': '60',
    };
    
    const tvInterval = intervalMap[selectedInterval] || '1';
    
    // Generate cache buster to force refresh
    const cacheBuster = Date.now();
    
    const config = {
      symbol,
      interval: tvInterval,
      hide_side_toolbar: "1",
      allow_symbol_change: "1",
      save_image: "1",
      backgroundColor: "#1a1a1a",
      studies: "[]",
      theme: "Dark",
      style: "1",
      timezone: "Etc/UTC",
      studies_overrides: "{}",
    };
    const encodedConfig = encodeURIComponent(JSON.stringify(config));
    return `https://s.tradingview.com/widgetembed/?hideideas=1&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&locale=en&_cb=${cacheBuster}#${encodedConfig}`;
  };

  const activeTradesList = activeTrades.filter(t => t.status === 'active').map(trade => {
    const currentPrice = prices[trade.asset] || parseFloat(trade.entryPrice);
    return {
      id: trade.id,
      asset: trade.asset,
      direction: trade.direction as 'up' | 'down',
      amount: parseFloat(trade.amount),
      entryPrice: parseFloat(trade.entryPrice),
      currentPrice,
      timeRemaining: Math.max(0, Math.round((new Date(trade.expiresAt).getTime() - Date.now()) / 1000)),
      payout: 0.85,
    };
  });

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex gap-2 overflow-x-auto px-4 py-2">
        {cryptoPairs.map((pair) => (
          <button
            key={pair.symbol}
            onClick={() => setSelectedAssetSymbol(pair.symbol)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
              selectedAssetSymbol === pair.symbol
                ? "bg-primary text-primary-foreground"
                : "bg-card hover-elevate"
            }`}
            data-testid={`button-asset-${pair.symbol.replace("/", "-").toLowerCase()}`}
          >
            <span className="font-semibold">{pair.baseSymbol}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between px-4 py-3 bg-card border-b border-gray-700">
        <div className="flex gap-2 overflow-x-auto flex-1">
          {(['1m', '5m', '15m', '30m', '1h'] as const).map((interval) => (
            <button
              key={interval}
              onClick={() => setSelectedInterval(interval)}
              className={`px-3 py-1 rounded text-sm font-semibold transition-colors whitespace-nowrap ${
                selectedInterval === interval
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background hover-elevate'
              }`}
              data-testid={`button-interval-${interval}`}
            >
              {interval}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-4">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Candle Closes In</p>
            <p className="text-lg font-mono font-bold text-primary" data-testid="text-candle-countdown">
              {String(Math.floor(candleCountdown / 60)).padStart(2, '0')}:{String(candleCountdown % 60).padStart(2, '0')}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Chart and Form Section - Scrollable Together */}
        <div className="flex-1 overflow-y-auto flex flex-col">
          {/* Chart */}
          <div className="border border-gray-700 h-96 w-full flex-shrink-0">
            <TradingViewChart symbol={getTradingViewSymbol()} interval={selectedInterval} />
          </div>

          {/* Trading Form */}
          <div className="space-y-3 px-4 py-4 bg-card flex-shrink-0">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-2 text-muted-foreground">
                  Select Timer
                </label>
                <Select value={timer} onValueChange={setTimer}>
                  <SelectTrigger className="w-full text-sm" data-testid="select-timer">
                    <SelectValue placeholder="Choose a time" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMERS.map((t) => (
                      <SelectItem key={t.value} value={t.value.toString()}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-2 text-muted-foreground">
                  Enter Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="pl-7 text-sm"
                    data-testid="input-trade-amount"
                    min="1"
                    step="10"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleTrade("down")}
                disabled={loading || placeTradeMutation.isPending}
                className="relative overflow-hidden rounded-lg bg-red-600 hover:bg-red-700 active:bg-red-800 disabled:opacity-50 p-4 text-white font-bold text-lg transition-all min-h-16 flex items-center justify-center gap-2"
                data-testid="button-trade-down"
              >
                <ArrowDown className="w-5 h-5" />
                DOWN
              </button>

              <button
                onClick={() => handleTrade("up")}
                disabled={loading || placeTradeMutation.isPending}
                className="relative overflow-hidden rounded-lg bg-green-600 hover:bg-green-700 active:bg-green-800 disabled:opacity-50 p-4 text-white font-bold text-lg transition-all min-h-16 flex items-center justify-center gap-2"
                data-testid="button-trade-up"
              >
                <ArrowUp className="w-5 h-5" />
                UP
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Payout</p>
                <p className="font-bold text-lg">85%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Profit</p>
                <p className="font-bold text-lg text-green-600">
                  ${amount ? (parseFloat(amount) * 0.85).toFixed(2) : "0.00"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Active Trades Section - Separate Below */}
        {activeTradesList.length > 0 && (
          <div className="border-t border-gray-700 overflow-y-auto max-h-64 px-4 py-4 space-y-3 bg-background">
            <div className="flex items-center gap-2 sticky top-0 bg-background">
              <Activity className="w-4 h-4 text-muted-foreground" />
              <h3 className="font-semibold text-sm">Active Trades ({activeTradesList.length})</h3>
            </div>
            <div className="space-y-3">
              {activeTradesList.map((trade) => (
                <ActiveTradeCard key={trade.id} {...trade} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
