import TradingInterface from '../TradingInterface';

export default function TradingInterfaceExample() {
  return (
    <TradingInterface 
      currentPrice={43567.89} 
      asset="BTC/USD" 
      priceChange={2.34}
      onTrade={(direction, amount, duration) => {
        console.log('Trade placed:', { direction, amount, duration });
      }}
    />
  );
}
