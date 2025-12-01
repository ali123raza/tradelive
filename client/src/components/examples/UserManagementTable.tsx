import UserManagementTable from '../UserManagementTable';

const mockUsers = [
  {
    id: '1',
    username: 'trader_pro',
    email: 'trader@demo.com',
    balance: 10500,
    totalTrades: 234,
    winRate: 45,
    kycVerified: true,
  },
  {
    id: '2',
    username: 'crypto_king',
    email: 'king@demo.com',
    balance: 8200,
    totalTrades: 189,
    winRate: 38,
    kycVerified: false,
  },
  {
    id: '3',
    username: 'btc_enthusiast',
    email: 'btc@demo.com',
    balance: 15700,
    totalTrades: 456,
    winRate: 52,
    kycVerified: true,
  },
];

export default function UserManagementTableExample() {
  return (
    <UserManagementTable 
      users={mockUsers}
      onToggleKyc={(userId, verified) => console.log('Toggle KYC:', userId, verified)}
      onViewUser={(userId) => console.log('View user:', userId)}
      onBanUser={(userId) => console.log('Ban user:', userId)}
    />
  );
}
