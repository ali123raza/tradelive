import ProfileSection from '../ProfileSection';

export default function ProfileSectionExample() {
  return (
    <ProfileSection 
      username="trader_pro"
      email="trader@demo.com"
      balance={10500}
      kycStatus="not_submitted"
    />
  );
}
