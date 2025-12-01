import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/lib/websocket";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { TrendingUp, TrendingDown, Search } from "lucide-react";

interface CryptoPair {
  id: string;
  symbol: string;
  baseSymbol: string;
  displayName: string;
  currentPrice: string;
}

export default function Markets() {
  const [, setLocation] = useLocation();
  const [category, setCategory] = useState<'all' | 'gainers' | 'losers'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { prices, priceHistory } = useWebSocket();

  const { data: pairs = [] } = useQuery<CryptoPair[]>({
    queryKey: ['/api/crypto-pairs'],
  });

  const pairsWithPriceChange = useMemo(() => {
    return pairs.map(pair => {
      const currentPriceNum = typeof prices[pair.symbol] === 'number' ? prices[pair.symbol] : parseFloat(pair.currentPrice);
      
      // Calculate change using price history
      const history = priceHistory[pair.symbol] || [];
      let change = 0;
      
      if (history.length >= 2) {
        const openingPrice = history[0]; // First price in history
        const closingPrice = history[history.length - 1]; // Last price in history
        change = openingPrice > 0 ? ((closingPrice - openingPrice) / openingPrice) * 100 : 0;
      }
      
      return { ...pair, currentPriceNum, change };
    });
  }, [pairs, prices, priceHistory]);

  const filteredPairs = useMemo(() => {
    let filtered = pairsWithPriceChange;
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.symbol.toLowerCase().includes(query) ||
        p.baseSymbol.toLowerCase().includes(query) ||
        p.displayName.toLowerCase().includes(query)
      );
    }
    
    if (category === 'gainers') {
      filtered = filtered.filter(p => p.change > 0).sort((a, b) => b.change - a.change);
    } else if (category === 'losers') {
      filtered = filtered.filter(p => p.change < 0).sort((a, b) => a.change - b.change);
    }
    // For 'all', keep original order - don't sort
    
    return filtered;
  }, [pairsWithPriceChange, category, searchQuery]);

  const handleSelectPair = (symbol: string) => {
    setLocation(`/trading?pair=${symbol}`);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search coins (Bitcoin, BTC, ETH...)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-search-markets"
        />
      </div>

      <div className="flex gap-2 sticky top-14 bg-background z-10">
        <button
          onClick={() => setCategory('all')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            category === 'all' 
              ? 'bg-primary text-primary-foreground' 
              : 'bg-card hover-elevate'
          }`}
          data-testid="button-category-all"
        >
          All Coins
        </button>
        <button
          onClick={() => setCategory('gainers')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            category === 'gainers' 
              ? 'bg-success text-success-foreground' 
              : 'bg-card hover-elevate'
          }`}
          data-testid="button-category-gainers"
        >
          Gainers
        </button>
        <button
          onClick={() => setCategory('losers')}
          className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
            category === 'losers' 
              ? 'bg-destructive text-destructive-foreground' 
              : 'bg-card hover-elevate'
          }`}
          data-testid="button-category-losers"
        >
          Losers
        </button>
      </div>

      <div className="space-y-2">
        {filteredPairs.map((pair) => (
          <Card
            key={pair.id}
            className="p-4 cursor-pointer hover-elevate transition-all"
            onClick={() => handleSelectPair(pair.symbol)}
            data-testid={`card-market-${pair.symbol.replace('/', '-').toLowerCase()}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold">{pair.baseSymbol}</p>
                  <p className="text-xs text-muted-foreground">{pair.symbol}</p>
                </div>
                <p className="text-xs text-muted-foreground">{pair.displayName}</p>
              </div>
              
              <div className="text-right">
                <p className="font-mono font-semibold" data-testid={`text-price-${pair.symbol.replace('/', '-').toLowerCase()}`}>
                  ${pair.currentPriceNum.toFixed(pair.currentPrice.includes('.') && pair.currentPrice.split('.')[1].length > 2 ? 8 : 2)}
                </p>
                <Badge 
                  variant={pair.change >= 0 ? "default" : "destructive"}
                  className="mt-1"
                  data-testid={`badge-change-${pair.symbol.replace('/', '-').toLowerCase()}`}
                >
                  <div className="flex items-center gap-1">
                    {pair.change >= 0 ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {pair.change >= 0 ? '+' : ''}{pair.change.toFixed(2)}%
                  </div>
                </Badge>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
