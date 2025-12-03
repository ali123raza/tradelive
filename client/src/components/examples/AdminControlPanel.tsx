import AdminControlPanel from '../AdminControlPanel';

export default function AdminControlPanelExample() {
  return (
    <AdminControlPanel 
      initialPayout={85}
      onSave={(payout) => {
        console.log('Settings saved:', { payout });
      }}
    />
  );
}
