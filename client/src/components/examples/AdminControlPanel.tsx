import AdminControlPanel from '../AdminControlPanel';

export default function AdminControlPanelExample() {
  return (
    <AdminControlPanel 
      initialWinRate={42}
      initialPayout={85}
      onSave={(winRate, payout) => {
        console.log('Settings saved:', { winRate, payout });
      }}
    />
  );
}
