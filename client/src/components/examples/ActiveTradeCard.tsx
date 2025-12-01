import ActiveTradeCard from '../ActiveTradeCard';

export default function ActiveTradeCardExample() {
  return (
    <div className="space-y-4 max-w-md">
      <ActiveTradeCard
        id="1"
        asset="BTC/USD"
        direction="up"
        amount={50}
        entryPrice={43500}
        currentPrice={43567.89}
        timeRemaining={45}
        payout={0.85}
      />
      <ActiveTradeCard
        id="2"
        asset="ETH/USD"
        direction="down"
        amount={25}
        entryPrice={2300}
        currentPrice={2315.50}
        timeRemaining={125}
        payout={0.85}
      />
    </div>
  );
}
