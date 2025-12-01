import StatsCard from '../StatsCard';
import { TrendingUp, Users, Activity, DollarSign } from 'lucide-react';

export default function StatsCardExample() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatsCard
        label="Total Trades"
        value="1,234"
        icon={Activity}
        trend={12.5}
      />
      <StatsCard
        label="Active Users"
        value="456"
        icon={Users}
        trend={-2.3}
      />
      <StatsCard
        label="Revenue"
        value="$12,450"
        icon={DollarSign}
        trend={8.7}
      />
      <StatsCard
        label="Win Rate"
        value="42%"
        icon={TrendingUp}
        subtext="Platform average"
      />
    </div>
  );
}
