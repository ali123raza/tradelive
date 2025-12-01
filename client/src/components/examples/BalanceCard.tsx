import BalanceCard from '../BalanceCard';

export default function BalanceCardExample() {
  return (
    <BalanceCard 
      balance={10500.50} 
      profitLoss={342.75} 
      profitLossPercentage={3.37} 
    />
  );
}
