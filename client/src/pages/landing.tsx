import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLocation } from 'wouter';
import { ArrowRight, Zap, Shield, Globe, TrendingUp, TrendingDown } from 'lucide-react';
import { useMemo } from 'react';
import { useWebSocket } from '@/lib/websocket';

export default function Landing() {
  const [, setLocation] = useLocation();

  // Fetch crypto pairs
  const { data: pairs = [] } = useQuery<any[]>({
    queryKey: ['/api/crypto-pairs'],
  });

  // Get real-time prices from WebSocket
  const { prices, priceHistory } = useWebSocket();

  const topPairs = useMemo(() => {
    const pairsWithChange = pairs.map(pair => {
      const currentPriceNum = typeof prices[pair.symbol] === 'number' ? prices[pair.symbol] : parseFloat(pair.currentPrice);
      const history = priceHistory[pair.symbol] || [];
      let change = 0;
      
      if (history.length >= 2) {
        const openingPrice = history[0];
        const closingPrice = history[history.length - 1];
        change = openingPrice > 0 ? ((closingPrice - openingPrice) / openingPrice) * 100 : 0;
      }
      
      return { ...pair, currentPriceNum, change };
    });

    return pairsWithChange.slice(0, 8);
  }, [pairs, prices, priceHistory]);

  const handleTradeClick = () => {
    setLocation('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">TradeLive</span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            <a href="#hero" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Home</a>
            <a href="#markets" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Markets</a>
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
          </nav>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setLocation('/login')}
              data-testid="button-header-login"
            >
              Login
            </Button>
            <Button
              onClick={() => setLocation('/signup')}
              data-testid="button-header-signup"
            >
              Sign Up
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="hero" className="relative overflow-hidden px-4 py-20 md:py-32 bg-background">
        {/* Gradient blur background */}
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-accent/3 to-transparent blur-3xl"></div>
        
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight">
                Trade Crypto Binary Options
                <span className="block bg-gradient-to-r from-primary via-accent to-destructive text-transparent bg-clip-text">
                  Like a Pro
                </span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
                Real-time price tracking, instant execution, and professional-grade trading tools. Join thousands of traders on TradeLive.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button
                size="lg"
                onClick={() => setLocation('/signup')}
                data-testid="button-hero-signup"
              >
                Start Trading <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setLocation('/login')}
                data-testid="button-hero-login"
              >
                Sign In
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-12">
              <div className="p-4 rounded-lg border border-border bg-card/50 backdrop-blur">
                <p className="text-muted-foreground text-sm">24/7 Trading</p>
                <p className="text-2xl font-bold text-foreground mt-1">365 Days</p>
              </div>
              <div className="p-4 rounded-lg border border-border bg-card/50 backdrop-blur">
                <p className="text-muted-foreground text-sm">Crypto Assets</p>
                <p className="text-2xl font-bold text-foreground mt-1">24 Pairs</p>
              </div>
              <div className="p-4 rounded-lg border border-border bg-card/50 backdrop-blur">
                <p className="text-muted-foreground text-sm">Execution Speed</p>
                <p className="text-2xl font-bold text-foreground mt-1">&lt;100ms</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative px-4 py-16 md:py-24 bg-background">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">Why Choose TradeLive</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 border-border bg-card/50 backdrop-blur">
              <Zap className="w-8 h-8 text-primary mb-4" />
              <h3 className="text-lg font-bold text-foreground mb-2">Lightning Fast</h3>
              <p className="text-muted-foreground">Execution under 100ms with WebSocket real-time updates</p>
            </Card>

            <Card className="p-6 border-border bg-card/50 backdrop-blur">
              <Shield className="w-8 h-8 text-primary mb-4" />
              <h3 className="text-lg font-bold text-foreground mb-2">Secure & Regulated</h3>
              <p className="text-muted-foreground">KYC verified, encrypted transactions, and cold wallet storage</p>
            </Card>

            <Card className="p-6 border-border bg-card/50 backdrop-blur">
              <Globe className="w-8 h-8 text-primary mb-4" />
              <h3 className="text-lg font-bold text-foreground mb-2">Global Access</h3>
              <p className="text-muted-foreground">Trade from anywhere, anytime with our mobile-first platform</p>
            </Card>
          </div>
        </div>
      </section>

      {/* Markets Section */}
      <section id="markets" className="relative px-4 py-16 md:py-24 bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Live Markets</h2>
            <p className="text-muted-foreground">Real-time cryptocurrency prices and market movements</p>
          </div>

          {/* Markets Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {topPairs.map((pair) => (
              <Card
                key={pair.id}
                className="p-4 border-border bg-card/50 backdrop-blur hover:bg-card cursor-pointer transition-all hover-elevate"
                onClick={handleTradeClick}
                data-testid={`card-landing-market-${pair.symbol.replace('/', '-').toLowerCase()}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-bold text-foreground">{pair.baseSymbol}</p>
                      <p className="text-xs text-muted-foreground">{pair.displayName}</p>
                    </div>
                    <Badge
                      variant={pair.change >= 0 ? "default" : "destructive"}
                      className="flex items-center gap-1"
                    >
                      {pair.change >= 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      {pair.change >= 0 ? '+' : ''}{pair.change.toFixed(2)}%
                    </Badge>
                  </div>

                  <div>
                    <p className="text-2xl font-mono font-bold text-foreground">
                      ${pair.currentPriceNum.toFixed(pair.currentPrice.includes('.') && pair.currentPrice.split('.')[1].length > 2 ? 8 : 2)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border">
                    <p className="text-xs text-muted-foreground">Click to start trading</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Button
              size="lg"
              onClick={() => setLocation('/login')}
              data-testid="button-markets-trade"
            >
              Explore All Markets <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative px-4 py-16 md:py-24 border-t border-border bg-background">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">Ready to Start Trading?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join our community of traders and start earning with binary options trading today.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={() => setLocation('/signup')}
              data-testid="button-cta-signup"
            >
              Create Account Now <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => setLocation('/login')}
              data-testid="button-cta-login"
            >
              Already have an account?
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-background px-4 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Zap className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-foreground">TradeLive</span>
            </div>
            <p className="text-muted-foreground text-sm">© 2025 TradeLive. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
