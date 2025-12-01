import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { UserPlus } from 'lucide-react';

// Phone format configs: length, pattern example
const PHONE_FORMATS: Record<string, { minLength: number; maxLength: number; placeholder: string }> = {
  '+1': { minLength: 10, maxLength: 10, placeholder: '(555) 000-0000' },
  '+20': { minLength: 9, maxLength: 10, placeholder: '100 000 000' },
  '+27': { minLength: 9, maxLength: 9, placeholder: '01 000 0000' },
  '+30': { minLength: 9, maxLength: 10, placeholder: '210 000 0000' },
  '+31': { minLength: 9, maxLength: 9, placeholder: '6 00000000' },
  '+32': { minLength: 8, maxLength: 9, placeholder: '4 000 00 00' },
  '+33': { minLength: 8, maxLength: 9, placeholder: '1 00 00 00 00' },
  '+34': { minLength: 9, maxLength: 9, placeholder: '900 000 000' },
  '+36': { minLength: 7, maxLength: 9, placeholder: '1 000 0000' },
  '+39': { minLength: 10, maxLength: 10, placeholder: '06 1000 0000' },
  '+40': { minLength: 8, maxLength: 9, placeholder: '21 000 0000' },
  '+41': { minLength: 9, maxLength: 9, placeholder: '44 000 00 00' },
  '+43': { minLength: 9, maxLength: 13, placeholder: '1 000 000000' },
  '+44': { minLength: 10, maxLength: 11, placeholder: '20 7000 0000' },
  '+45': { minLength: 8, maxLength: 8, placeholder: '40 00 00 00' },
  '+46': { minLength: 7, maxLength: 9, placeholder: '8 000 00000' },
  '+47': { minLength: 8, maxLength: 8, placeholder: '2000 0000' },
  '+48': { minLength: 9, maxLength: 9, placeholder: '22 000 0000' },
  '+49': { minLength: 9, maxLength: 11, placeholder: '30 000000000' },
  '+51': { minLength: 9, maxLength: 9, placeholder: '1 0000 0000' },
  '+52': { minLength: 10, maxLength: 10, placeholder: '55 0000 0000' },
  '+55': { minLength: 10, maxLength: 11, placeholder: '11 9 0000 0000' },
  '+61': { minLength: 9, maxLength: 9, placeholder: '2 0000 0000' },
  '+81': { minLength: 9, maxLength: 10, placeholder: '90 0000 0000' },
  '+82': { minLength: 9, maxLength: 10, placeholder: '10 0000 0000' },
  '+86': { minLength: 10, maxLength: 11, placeholder: '10 0000 00000' },
  '+91': { minLength: 10, maxLength: 10, placeholder: '98765 43210' },
};

const COUNTRY_CODES = [
  { code: '+1', country: 'United States' },
  { code: '+1', country: 'Canada' },
  { code: '+1', country: 'Bahamas' },
  { code: '+1', country: 'Bermuda' },
  { code: '+1', country: 'Barbados' },
  { code: '+1', country: 'Jamaica' },
  { code: '+1', country: 'Trinidad and Tobago' },
  { code: '+1', country: 'Puerto Rico' },
  { code: '+1', country: 'Dominican Republic' },
  { code: '+20', country: 'Egypt' },
  { code: '+27', country: 'South Africa' },
  { code: '+30', country: 'Greece' },
  { code: '+31', country: 'Netherlands' },
  { code: '+32', country: 'Belgium' },
  { code: '+33', country: 'France' },
  { code: '+34', country: 'Spain' },
  { code: '+36', country: 'Hungary' },
  { code: '+39', country: 'Italy' },
  { code: '+40', country: 'Romania' },
  { code: '+41', country: 'Switzerland' },
  { code: '+43', country: 'Austria' },
  { code: '+44', country: 'United Kingdom' },
  { code: '+45', country: 'Denmark' },
  { code: '+46', country: 'Sweden' },
  { code: '+47', country: 'Norway' },
  { code: '+48', country: 'Poland' },
  { code: '+49', country: 'Germany' },
  { code: '+51', country: 'Peru' },
  { code: '+52', country: 'Mexico' },
  { code: '+53', country: 'Cuba' },
  { code: '+54', country: 'Argentina' },
  { code: '+55', country: 'Brazil' },
  { code: '+56', country: 'Chile' },
  { code: '+57', country: 'Colombia' },
  { code: '+58', country: 'Venezuela' },
  { code: '+60', country: 'Malaysia' },
  { code: '+61', country: 'Australia' },
  { code: '+62', country: 'Indonesia' },
  { code: '+63', country: 'Philippines' },
  { code: '+64', country: 'New Zealand' },
  { code: '+65', country: 'Singapore' },
  { code: '+66', country: 'Thailand' },
  { code: '+81', country: 'Japan' },
  { code: '+82', country: 'South Korea' },
  { code: '+84', country: 'Vietnam' },
  { code: '+86', country: 'China' },
  { code: '+90', country: 'Turkey' },
  { code: '+91', country: 'India' },
  { code: '+92', country: 'Pakistan' },
  { code: '+93', country: 'Afghanistan' },
  { code: '+94', country: 'Sri Lanka' },
  { code: '+95', country: 'Myanmar' },
  { code: '+98', country: 'Iran' },
  { code: '+212', country: 'Morocco' },
  { code: '+213', country: 'Algeria' },
  { code: '+216', country: 'Tunisia' },
  { code: '+218', country: 'Libya' },
  { code: '+220', country: 'Gambia' },
  { code: '+221', country: 'Senegal' },
  { code: '+222', country: 'Mauritania' },
  { code: '+223', country: 'Mali' },
  { code: '+224', country: 'Guinea' },
  { code: '+225', country: 'Ivory Coast' },
  { code: '+226', country: 'Burkina Faso' },
  { code: '+227', country: 'Niger' },
  { code: '+228', country: 'Togo' },
  { code: '+229', country: 'Benin' },
  { code: '+230', country: 'Mauritius' },
  { code: '+231', country: 'Liberia' },
  { code: '+232', country: 'Sierra Leone' },
  { code: '+233', country: 'Ghana' },
  { code: '+234', country: 'Nigeria' },
  { code: '+235', country: 'Chad' },
  { code: '+236', country: 'Central African Republic' },
  { code: '+237', country: 'Cameroon' },
  { code: '+238', country: 'Cape Verde' },
  { code: '+239', country: 'Sao Tome and Principe' },
  { code: '+240', country: 'Equatorial Guinea' },
  { code: '+241', country: 'Gabon' },
  { code: '+242', country: 'Congo' },
  { code: '+243', country: 'Democratic Republic of Congo' },
  { code: '+244', country: 'Angola' },
  { code: '+245', country: 'Guinea-Bissau' },
  { code: '+246', country: 'Diego Garcia' },
  { code: '+248', country: 'Seychelles' },
  { code: '+249', country: 'Sudan' },
  { code: '+250', country: 'Rwanda' },
  { code: '+251', country: 'Ethiopia' },
  { code: '+252', country: 'Somalia' },
  { code: '+253', country: 'Djibouti' },
  { code: '+254', country: 'Kenya' },
  { code: '+255', country: 'Tanzania' },
  { code: '+256', country: 'Uganda' },
  { code: '+257', country: 'Burundi' },
  { code: '+258', country: 'Mozambique' },
  { code: '+260', country: 'Zambia' },
  { code: '+261', country: 'Madagascar' },
  { code: '+262', country: 'Reunion' },
  { code: '+263', country: 'Zimbabwe' },
  { code: '+264', country: 'Namibia' },
  { code: '+265', country: 'Malawi' },
  { code: '+266', country: 'Lesotho' },
  { code: '+267', country: 'Botswana' },
  { code: '+268', country: 'Eswatini' },
  { code: '+290', country: 'Saint Helena' },
  { code: '+291', country: 'Eritrea' },
  { code: '+297', country: 'Aruba' },
  { code: '+298', country: 'Faroe Islands' },
  { code: '+299', country: 'Greenland' },
  { code: '+350', country: 'Gibraltar' },
  { code: '+351', country: 'Portugal' },
  { code: '+352', country: 'Luxembourg' },
  { code: '+353', country: 'Ireland' },
  { code: '+354', country: 'Iceland' },
  { code: '+355', country: 'Albania' },
  { code: '+356', country: 'Malta' },
  { code: '+357', country: 'Cyprus' },
  { code: '+358', country: 'Finland' },
  { code: '+359', country: 'Bulgaria' },
  { code: '+370', country: 'Lithuania' },
  { code: '+371', country: 'Latvia' },
  { code: '+372', country: 'Estonia' },
  { code: '+373', country: 'Moldova' },
  { code: '+374', country: 'Armenia' },
  { code: '+375', country: 'Belarus' },
  { code: '+376', country: 'Andorra' },
  { code: '+377', country: 'Monaco' },
  { code: '+378', country: 'San Marino' },
  { code: '+380', country: 'Ukraine' },
  { code: '+381', country: 'Serbia' },
  { code: '+382', country: 'Montenegro' },
  { code: '+383', country: 'Kosovo' },
  { code: '+385', country: 'Croatia' },
  { code: '+386', country: 'Slovenia' },
  { code: '+387', country: 'Bosnia and Herzegovina' },
  { code: '+389', country: 'North Macedonia' },
  { code: '+420', country: 'Czech Republic' },
  { code: '+421', country: 'Slovakia' },
  { code: '+423', country: 'Liechtenstein' },
  { code: '+500', country: 'Falkland Islands' },
  { code: '+501', country: 'Belize' },
  { code: '+502', country: 'Guatemala' },
  { code: '+503', country: 'El Salvador' },
  { code: '+504', country: 'Honduras' },
  { code: '+505', country: 'Nicaragua' },
  { code: '+506', country: 'Costa Rica' },
  { code: '+507', country: 'Panama' },
  { code: '+508', country: 'Saint Pierre and Miquelon' },
  { code: '+509', country: 'Haiti' },
  { code: '+590', country: 'Guadeloupe' },
  { code: '+591', country: 'Bolivia' },
  { code: '+592', country: 'Guyana' },
  { code: '+593', country: 'Ecuador' },
  { code: '+594', country: 'French Guiana' },
  { code: '+595', country: 'Paraguay' },
  { code: '+596', country: 'Martinique' },
  { code: '+597', country: 'Suriname' },
  { code: '+598', country: 'Uruguay' },
  { code: '+599', country: 'Curacao' },
  { code: '+670', country: 'East Timor' },
  { code: '+672', country: 'Norfolk Island' },
  { code: '+673', country: 'Brunei' },
  { code: '+674', country: 'Nauru' },
  { code: '+675', country: 'Papua New Guinea' },
  { code: '+676', country: 'Tonga' },
  { code: '+677', country: 'Solomon Islands' },
  { code: '+678', country: 'Vanuatu' },
  { code: '+679', country: 'Fiji' },
  { code: '+680', country: 'Palau' },
  { code: '+681', country: 'Wallis and Futuna' },
  { code: '+682', country: 'Cook Islands' },
  { code: '+683', country: 'Niue' },
  { code: '+684', country: 'American Samoa' },
  { code: '+685', country: 'Samoa' },
  { code: '+686', country: 'Kiribati' },
  { code: '+687', country: 'New Caledonia' },
  { code: '+688', country: 'Tuvalu' },
  { code: '+689', country: 'French Polynesia' },
  { code: '+690', country: 'Tokelau' },
  { code: '+691', country: 'Micronesia' },
  { code: '+692', country: 'Marshall Islands' },
  { code: '+850', country: 'North Korea' },
  { code: '+852', country: 'Hong Kong' },
  { code: '+853', country: 'Macau' },
  { code: '+855', country: 'Cambodia' },
  { code: '+856', country: 'Laos' },
  { code: '+880', country: 'Bangladesh' },
  { code: '+886', country: 'Taiwan' },
  { code: '+960', country: 'Maldives' },
  { code: '+961', country: 'Lebanon' },
  { code: '+962', country: 'Jordan' },
  { code: '+963', country: 'Syria' },
  { code: '+964', country: 'Iraq' },
  { code: '+965', country: 'Kuwait' },
  { code: '+966', country: 'Saudi Arabia' },
  { code: '+967', country: 'Yemen' },
  { code: '+968', country: 'Oman' },
  { code: '+970', country: 'Palestine' },
  { code: '+971', country: 'United Arab Emirates' },
  { code: '+972', country: 'Israel' },
  { code: '+973', country: 'Bahrain' },
  { code: '+974', country: 'Qatar' },
  { code: '+975', country: 'Bhutan' },
  { code: '+976', country: 'Mongolia' },
  { code: '+977', country: 'Nepal' },
  { code: '+992', country: 'Tajikistan' },
  { code: '+993', country: 'Turkmenistan' },
  { code: '+994', country: 'Azerbaijan' },
  { code: '+995', country: 'Georgia' },
  { code: '+996', country: 'Kyrgyzstan' },
  { code: '+998', country: 'Uzbekistan' },
  { code: '+7', country: 'Russia' },
  { code: '+7', country: 'Kazakhstan' },
];

export default function Signup() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    countryCode: '+1',
    phoneNumber: '',
    dateOfBirth: '',
    country: '',
    city: '',
    referralCode: '',
    termsAccepted: false,
  });
  const [loading, setLoading] = useState(false);
  const [referralMode, setReferralMode] = useState<'optional' | 'required'>('optional');
  const [bonusAmount, setBonusAmount] = useState('10');
  const { register } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Format phone number based on country code
  const formatPhoneNumber = (value: string, countryCode: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    const format = PHONE_FORMATS[countryCode];
    if (!format) return digitsOnly;
    
    // Limit to max length
    if (digitsOnly.length > format.maxLength) {
      return digitsOnly.slice(0, format.maxLength);
    }
    return digitsOnly;
  };

  const getPhonePlaceholder = () => {
    const format = PHONE_FORMATS[formData.countryCode];
    return format ? format.placeholder : 'Enter phone number';
  };

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/config');
        if (res.ok) {
          const data = await res.json();
          setReferralMode(data.referralSignupMode || 'optional');
          setBonusAmount(data.referralBonusAmount || '10');
        }
      } catch (error) {
        console.error('Failed to fetch config:', error);
      }
    };
    
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    if (refCode) {
      setFormData(prev => ({ ...prev, referralCode: refCode }));
    }
    
    fetchConfig();
  }, []);

  const handleNext = () => {
    if (step === 1) {
      if (!formData.firstName.trim()) {
        toast({ title: 'Error', description: 'First name is required', variant: 'destructive' });
        return;
      }
      if (!formData.lastName.trim()) {
        toast({ title: 'Error', description: 'Last name is required', variant: 'destructive' });
        return;
      }
      if (!formData.email.trim()) {
        toast({ title: 'Error', description: 'Email is required', variant: 'destructive' });
        return;
      }
      if (!formData.phoneNumber.trim()) {
        toast({ title: 'Error', description: 'Phone number is required', variant: 'destructive' });
        return;
      }
      const phoneFormat = PHONE_FORMATS[formData.countryCode];
      if (phoneFormat && formData.phoneNumber.length < phoneFormat.minLength) {
        toast({ title: 'Error', description: `Phone number must be at least ${phoneFormat.minLength} digits`, variant: 'destructive' });
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!formData.dateOfBirth) {
        toast({ title: 'Error', description: 'Date of birth is required', variant: 'destructive' });
        return;
      }
      if (!formData.country.trim()) {
        toast({ title: 'Error', description: 'Country is required', variant: 'destructive' });
        return;
      }
      if (!formData.city.trim()) {
        toast({ title: 'Error', description: 'City is required', variant: 'destructive' });
        return;
      }
      setStep(3);
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.username.trim()) {
      toast({ title: 'Error', description: 'Username is required', variant: 'destructive' });
      return;
    }
    if (!formData.password) {
      toast({ title: 'Error', description: 'Password is required', variant: 'destructive' });
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    if (!formData.termsAccepted) {
      toast({ title: 'Error', description: 'Please accept the terms and conditions', variant: 'destructive' });
      return;
    }
    if (referralMode === 'required' && !formData.referralCode) {
      toast({ title: 'Error', description: 'Referral code is required', variant: 'destructive' });
      return;
    }

    setLoading(true);

    try {
      await register(formData.username, formData.email, formData.password, formData.referralCode || undefined);
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const userRes = await fetch('/api/auth/me');
      const userData = await userRes.json();
      
      const redirectPath = userData.isAdmin ? '/admin' : '/dashboard';
      setLocation(redirectPath);
      
      toast({
        title: 'Account created!',
        description: 'Your account is ready to trade.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Something went wrong',
        variant: 'destructive',
      });
      setLoading(false);
    }
  };

  const updateField = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => window.location.href = '/login'}
              className="text-primary hover:text-primary"
              data-testid="button-go-login-top"
            >
              Log In
            </Button>
          </div>
          <div className="w-16 h-16 rounded-lg bg-primary flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Create Account</h1>
          <p className="text-sm text-muted-foreground">TradeLive Platform</p>
          <div className="mt-4 flex justify-center gap-2">
            {[1, 2, 3].map(s => (
              <div key={s} className={`h-2 w-8 rounded-full ${s <= step ? 'bg-primary' : 'bg-muted'}`} />
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <>
              <p className="text-sm font-medium mb-4 text-muted-foreground">Step 1: Personal Information</p>
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">First Name</label>
                  <Input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                    placeholder="John"
                    data-testid="input-first-name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Last Name</label>
                  <Input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => updateField('lastName', e.target.value)}
                    placeholder="Doe"
                    data-testid="input-last-name"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Email</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="john@example.com"
                  data-testid="input-email"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Phone Number</label>
                <div className="flex gap-2">
                  <select
                    value={formData.countryCode}
                    onChange={(e) => updateField('countryCode', e.target.value)}
                    className="w-24 px-2 py-2 rounded-md border border-input bg-background text-foreground text-sm"
                    data-testid="select-country-code"
                  >
                    {COUNTRY_CODES.map((item, idx) => (
                      <option key={idx} value={item.code}>
                        {item.code} {item.country}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => updateField('phoneNumber', formatPhoneNumber(e.target.value, formData.countryCode))}
                    placeholder={getPhonePlaceholder()}
                    className="flex-1"
                    maxLength={PHONE_FORMATS[formData.countryCode]?.maxLength || 15}
                    data-testid="input-phone"
                  />
                </div>
              </div>

              <Button type="button" onClick={handleNext} className="w-full" data-testid="button-next-step">
                Next Step
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm font-medium mb-4 text-muted-foreground">Step 2: Location & Details</p>

              <div>
                <label className="text-sm font-medium mb-2 block">Date of Birth</label>
                <Input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  data-testid="input-dob"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">Country</label>
                  <Input
                    type="text"
                    value={formData.country}
                    onChange={(e) => updateField('country', e.target.value)}
                    placeholder="United States"
                    data-testid="input-country"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">City</label>
                  <Input
                    type="text"
                    value={formData.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="New York"
                    data-testid="input-city"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="button" onClick={handleBack} variant="outline" className="w-full" data-testid="button-back-step">
                  Back
                </Button>
                <Button type="button" onClick={handleNext} className="w-full" data-testid="button-next-step">
                  Next Step
                </Button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p className="text-sm font-medium mb-4 text-muted-foreground">Step 3: Account & Security</p>

              <div>
                <label className="text-sm font-medium mb-2 block">Username</label>
                <Input
                  type="text"
                  value={formData.username}
                  onChange={(e) => updateField('username', e.target.value)}
                  placeholder="Choose a username"
                  data-testid="input-username"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Password</label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  placeholder="Create a password"
                  data-testid="input-password"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Confirm Password</label>
                <Input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  placeholder="Confirm your password"
                  data-testid="input-confirm-password"
                />
              </div>

              {referralMode === 'required' && (
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Referral Code <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="text"
                    value={formData.referralCode}
                    onChange={(e) => updateField('referralCode', e.target.value)}
                    placeholder="Enter referral code"
                    data-testid="input-referral-code"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Get ${bonusAmount} bonus with a valid referral code</p>
                </div>
              )}

              {referralMode === 'optional' && (
                <div>
                  <label className="text-sm font-medium mb-2 block">Referral Code (Optional)</label>
                  <Input
                    type="text"
                    value={formData.referralCode}
                    onChange={(e) => updateField('referralCode', e.target.value)}
                    placeholder="Enter referral code for bonus"
                    data-testid="input-referral-code"
                  />
                  {formData.referralCode && <p className="text-xs text-muted-foreground mt-1">Get ${bonusAmount} bonus</p>}
                </div>
              )}

              <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                <input
                  type="checkbox"
                  id="terms"
                  checked={formData.termsAccepted}
                  onChange={(e) => updateField('termsAccepted', e.target.checked)}
                  className="w-4 h-4 mt-0.5 cursor-pointer"
                  data-testid="checkbox-terms"
                />
                <label htmlFor="terms" className="text-xs text-muted-foreground cursor-pointer">
                  I agree to the Terms of Service and Privacy Policy. I understand this is a demo platform with simulated trading.
                </label>
              </div>

              <div className="flex gap-2">
                <Button type="button" onClick={handleBack} variant="outline" className="w-full" data-testid="button-back-step">
                  Back
                </Button>
                <Button type="submit" className="w-full" disabled={loading} data-testid="button-signup">
                  {loading ? 'Creating account...' : 'Sign Up'}
                </Button>
              </div>
            </>
          )}
        </form>

        {step === 3 && (
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground mb-2">Already have an account?</p>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => window.location.href = '/login'}
              data-testid="button-go-login"
            >
              Log In
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
