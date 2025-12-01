import TradeHistoryItem from '../TradeHistoryItem';

export default function TradeHistoryItemExample() {
  return (
    <div className="space-y-3 max-w-md">
      <TradeHistoryItem
        asset="BTC/USD"
        direction="up"
        amount={50}
        outcome="win"
        profit={42.50}
        timestamp="2 minutes ago"
      />
      <TradeHistoryItem
        asset="ETH/USD"
        direction="down"
        amount={25}
        outcome="loss"
        profit={-25}
        timestamp="5 minutes ago"
      />
      <TradeHistoryItem
        asset="BNB/USD"
        direction="up"
        amount={100}
        outcome="win"
        profit={85}
        timestamp="12 minutes ago"
      />
    </div>
  );
}
