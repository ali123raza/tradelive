import WalletCard from '../WalletCard';

export default function WalletCardExample() {
  return (
    <div className="grid grid-cols-2 gap-4 max-w-2xl">
      <WalletCard 
        symbol="BTC" 
        name="Bitcoin" 
        balance={0.125} 
        usdValue={5432.50} 
        priceChange={2.45} 
      />
      <WalletCard 
        symbol="ETH" 
        name="Ethereum" 
        balance={2.5} 
        usdValue={4250.00} 
        priceChange={-1.23} 
      />
      <WalletCard 
        symbol="USDT" 
        name="Tether" 
        balance={1000} 
        usdValue={1000.00} 
        priceChange={0.01} 
      />
      <WalletCard 
        symbol="BNB" 
        name="Binance" 
        balance={5.2} 
        usdValue={1248.00} 
        priceChange={3.67} 
      />
    </div>
  );
}
