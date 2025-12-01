import PriceChart from '../PriceChart';

export default function PriceChartExample() {
  return (
    <PriceChart 
      asset="BTC/USD" 
      currentPrice={43567.89} 
      priceChange={2.34} 
    />
  );
}
