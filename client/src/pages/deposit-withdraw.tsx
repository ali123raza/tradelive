import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Plus, Minus, Wallet, Copy, Download, Upload, Loader2, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { useLocation } from 'wouter';

interface DepositMethod {
  id: string;
  displayName: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  processingTime: string;
  fee: number;
  paymentAddressType: string;
  paymentAddress: string;
}

interface Deposit {
  id: string;
  amount: string;
  method: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
}

interface WithdrawalMethod {
  id: string;
  displayName: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  processingTime: string;
  fee: number;
  addressType: string;
}

interface Withdrawal {
  id: string;
  amount: string;
  method: string;
  destination: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
}

export default function DepositWithdraw() {
  const { toast } = useToast();
  const [location] = useLocation();
  const [activeTab, setActiveTab] = useState('deposit');
  const [depositAmount, setDepositAmount] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<DepositMethod | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string>('');
  
  // Withdrawal state
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [selectedWithdrawMethod, setSelectedWithdrawMethod] = useState<WithdrawalMethod | null>(null);
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [userBalance, setUserBalance] = useState('0');
  const [userKycStatus, setUserKycStatus] = useState<string>('pending');

  // Read tab from URL on mount
  useEffect(() => {
    const params = new URLSearchParams(location.split('?')[1]);
    const tab = params.get('tab');
    if (tab === 'withdraw' || tab === 'deposit') {
      setActiveTab(tab);
    }
  }, [location]);

  // Fetch deposit methods
  const { data: allMethods = [], isLoading: isLoadingMethods } = useQuery<DepositMethod[]>({
    queryKey: ['/api/deposit-methods'],
    queryFn: async () => {
      const response = await fetch('/api/deposit-methods', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch deposit methods');
      return response.json();
    },
  });

  // Fetch user deposits (auto-refetch every 3 seconds)
  const { data: userDeposits = [], isLoading: isLoadingDeposits, refetch: refetchDeposits } = useQuery<Deposit[]>({
    queryKey: ['/api/user-deposits'],
    queryFn: async () => {
      const response = await fetch('/api/user-deposits', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch deposits');
      return response.json();
    },
    refetchInterval: 3000,
  });

  // Fetch withdrawal methods
  const { data: withdrawalMethods = [], isLoading: isLoadingWithdrawalMethods } = useQuery<WithdrawalMethod[]>({
    queryKey: ['/api/withdrawal-methods'],
    queryFn: async () => {
      const response = await fetch('/api/withdrawal-methods', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch withdrawal methods');
      return response.json();
    },
  });

  // Fetch user withdrawals (auto-refetch every 3 seconds)
  const { data: userWithdrawals = [], isLoading: isLoadingWithdrawals, refetch: refetchWithdrawals } = useQuery<Withdrawal[]>({
    queryKey: ['/api/withdrawals'],
    queryFn: async () => {
      const response = await fetch('/api/withdrawals', { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch withdrawals');
      return response.json();
    },
    refetchInterval: 3000,
  });

  // Fetch user balance and KYC status
  useEffect(() => {
    const fetchBalance = async () => {
      const response = await fetch('/api/auth/me', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        setUserBalance(data.balance || '0');
        setUserKycStatus(data.kycStatus || 'pending');
      }
    };
    fetchBalance();
  }, []);

  // Filter methods by amount
  const filteredMethods = selectedMethod ? [selectedMethod] : allMethods.filter(m => {
    if (!depositAmount) return true;
    const amount = parseFloat(depositAmount);
    return amount >= parseFloat(m.minAmount.toString()) && amount <= parseFloat(m.maxAmount.toString());
  });

  // Submit deposit mutation
  const submitDepositMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMethod || !depositAmount) throw new Error('Missing fields');
      
      const formData = new FormData();
      formData.append('amount', depositAmount);
      formData.append('methodId', selectedMethod.id);
      formData.append('method', selectedMethod.displayName.toLowerCase().replace(' ', '_'));
      if (proofFile) {
        formData.append('proof', proofFile);
      }
      
      const response = await fetch('/api/deposits', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to submit deposit');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Deposit request submitted' });
      setDepositAmount('');
      setSelectedMethod(null);
      setProofFile(null);
      setProofPreview('');
      queryClient.invalidateQueries({ queryKey: ['/api/user-deposits'] });
      setTimeout(() => refetchDeposits(), 100);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProofFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setProofPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitDeposit = () => {
    if (!depositAmount || !selectedMethod) {
      toast({ title: 'Error', description: 'Please enter amount and select method', variant: 'destructive' });
      return;
    }
    submitDepositMutation.mutate();
  };

  // Submit withdrawal mutation
  const submitWithdrawalMutation = useMutation({
    mutationFn: async () => {
      if (!selectedWithdrawMethod || !withdrawAmount || !withdrawDestination) throw new Error('Missing fields');
      
      const response = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: withdrawAmount,
          method: selectedWithdrawMethod.displayName,
          destination: withdrawDestination,
        }),
        credentials: 'include',
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to submit withdrawal');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Withdrawal request submitted' });
      setWithdrawAmount('');
      setSelectedWithdrawMethod(null);
      setWithdrawDestination('');
      queryClient.invalidateQueries({ queryKey: ['/api/withdrawals'] });
      setTimeout(() => refetchWithdrawals(), 100);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmitWithdrawal = () => {
    if (userKycStatus !== 'verified') {
      toast({ title: 'KYC Required', description: 'Please complete KYC verification to withdraw funds', variant: 'destructive' });
      return;
    }
    if (!withdrawAmount || !selectedWithdrawMethod || !withdrawDestination) {
      toast({ title: 'Error', description: 'Please fill in all fields', variant: 'destructive' });
      return;
    }
    const amount = parseFloat(withdrawAmount);
    const balance = parseFloat(userBalance);
    if (amount > balance) {
      toast({ title: 'Error', description: 'Insufficient balance', variant: 'destructive' });
      return;
    }
    submitWithdrawalMutation.mutate();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copied', description: 'Payment details copied to clipboard' });
  };

  const pendingDeposits = userDeposits.filter(d => d.status === 'pending');
  const approvedDeposits = userDeposits.filter(d => d.status === 'completed');
  const rejectedDeposits = userDeposits.filter(d => d.status === 'rejected');
  const pendingWithdrawals = userWithdrawals.filter(w => w.status === 'pending');
  const completedWithdrawals = userWithdrawals.filter(w => w.status === 'completed');
  const rejectedWithdrawals = userWithdrawals.filter(w => w.status === 'rejected');
  
  // Filter withdrawal methods by amount
  const filteredWithdrawalMethods = selectedWithdrawMethod ? [selectedWithdrawMethod] : withdrawalMethods.filter(m => {
    if (!withdrawAmount) return true;
    const amount = parseFloat(withdrawAmount);
    return amount >= parseFloat(m.minAmount.toString()) && amount <= parseFloat(m.maxAmount.toString());
  });

  return (
    <div className="space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
          <Wallet className="w-6 h-6" />
          Deposit & Withdraw
        </h1>
        <p className="text-sm text-muted-foreground">Manage your account funds</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="deposit" className="gap-2">
            <Plus className="w-4 h-4" />
            Deposit
          </TabsTrigger>
          <TabsTrigger value="withdraw" className="gap-2">
            <Minus className="w-4 h-4" />
            Withdraw
          </TabsTrigger>
        </TabsList>

        <TabsContent value="deposit" className="space-y-4">
          {/* Step 1: Enter Amount */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold">Step 1: Enter Deposit Amount</h2>
            <div>
              <label className="text-sm font-medium mb-2 block">Amount (USD)</label>
              <Input
                type="number"
                value={depositAmount}
                onChange={(e) => {
                  setDepositAmount(e.target.value);
                  setSelectedMethod(null);
                }}
                placeholder="Enter amount"
                min="0"
                data-testid="input-deposit-amount"
              />
              {depositAmount && (
                <p className="text-xs text-muted-foreground mt-2">
                  Available methods: {filteredMethods.length}
                </p>
              )}
            </div>
          </Card>

          {/* Step 2: Select Method */}
          {depositAmount && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-semibold">Step 2: Select Payment Method</h2>
              {isLoadingMethods ? (
                <div className="flex items-center justify-center py-8 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <p className="text-muted-foreground">Loading methods...</p>
                </div>
              ) : filteredMethods.length === 0 ? (
                <p className="text-center py-6 text-muted-foreground">No methods available for this amount</p>
              ) : (
                <div className="space-y-3">
                  {filteredMethods.map((method) => (
                    <div
                      key={method.id}
                      onClick={() => setSelectedMethod(method)}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedMethod?.id === method.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover-elevate'
                      }`}
                      data-testid={`button-deposit-method-${method.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold">{method.displayName}</h3>
                          <p className="text-sm text-muted-foreground mt-1">{method.description}</p>
                          <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                            <div>Min: ${method.minAmount}</div>
                            <div>Fee: {method.fee}%</div>
                            <div>Speed: {method.processingTime}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Step 3: Payment Details */}
          {selectedMethod && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-semibold">Step 3: Payment Details</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Payment Address ({selectedMethod.paymentAddressType})</p>
                  <div className="p-3 bg-muted rounded-lg flex items-center justify-between gap-2">
                    <code className="text-sm font-mono break-all">{selectedMethod.paymentAddress}</code>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => copyToClipboard(selectedMethod.paymentAddress)}
                      data-testid="button-copy-payment"
                      className="flex-shrink-0"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Amount:</span>
                    <span className="font-semibold">${depositAmount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Fee ({selectedMethod.fee}%):</span>
                    <span>${(parseFloat(depositAmount) * selectedMethod.fee / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold border-t pt-2">
                    <span>Total:</span>
                    <span>${(parseFloat(depositAmount) + parseFloat(depositAmount) * selectedMethod.fee / 100).toFixed(2)}</span>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-3">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Upload Payment Proof</label>
                    <p className="text-xs text-muted-foreground mb-2">Upload a screenshot or image showing your payment (receipt, transaction ID, etc.)</p>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleProofFileChange}
                      data-testid="input-proof-file"
                      className="block w-full text-sm border rounded-lg p-2 bg-muted cursor-pointer"
                    />
                    {proofPreview && (
                      <div className="mt-2">
                        <img src={proofPreview} alt="Proof preview" className="max-h-40 rounded-lg border" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSubmitDeposit}
                disabled={submitDepositMutation.isPending}
                className="w-full"
                data-testid="button-submit-deposit"
              >
                {submitDepositMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Submit Deposit Request
                  </>
                )}
              </Button>
            </Card>
          )}

          {/* Deposit History */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold">Deposit History</h2>
            {isLoadingDeposits ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : userDeposits.length === 0 ? (
              <p className="text-center py-6 text-muted-foreground">No deposits yet</p>
            ) : (
              <div className="space-y-3">
                {/* Pending Deposits */}
                {pendingDeposits.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Pending ({pendingDeposits.length})
                    </p>
                    <div className="space-y-2">
                      {pendingDeposits.map((deposit) => (
                        <div key={deposit.id} className="p-3 border rounded-lg bg-yellow-50/50 dark:bg-yellow-950/20">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">${deposit.amount}</p>
                              <p className="text-xs text-muted-foreground">{deposit.method}</p>
                            </div>
                            <Badge variant="outline">Pending</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(deposit.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Approved Deposits */}
                {approvedDeposits.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      Approved ({approvedDeposits.length})
                    </p>
                    <div className="space-y-2">
                      {approvedDeposits.map((deposit) => (
                        <div key={deposit.id} className="p-3 border rounded-lg bg-green-50/50 dark:bg-green-950/20">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">${deposit.amount}</p>
                              <p className="text-xs text-muted-foreground">{deposit.method}</p>
                            </div>
                            <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Approved</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(deposit.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rejected Deposits */}
                {rejectedDeposits.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <XCircle className="w-4 h-4" />
                      Rejected ({rejectedDeposits.length})
                    </p>
                    <div className="space-y-2">
                      {rejectedDeposits.map((deposit) => (
                        <div key={deposit.id} className="p-3 border rounded-lg bg-red-50/50 dark:bg-red-950/20">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">${deposit.amount}</p>
                              <p className="text-xs text-muted-foreground">{deposit.method}</p>
                            </div>
                            <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Rejected</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(deposit.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="withdraw" className="space-y-4">
          {/* KYC Verification Alert */}
          {userKycStatus !== 'verified' && (
            <Card className="p-4 bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800">
              <div className="flex gap-3 items-start">
                <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900 dark:text-red-100">KYC Verification Required</p>
                  <p className="text-sm text-red-800 dark:text-red-200 mt-1">
                    Your KYC verification is required before you can withdraw funds. Please complete your KYC verification in your profile.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Step 1: Enter Amount */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold">Step 1: Enter Withdrawal Amount</h2>
            <div>
              <label className="text-sm font-medium mb-2 block">Amount (USD)</label>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <Input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => {
                      setWithdrawAmount(e.target.value);
                      setSelectedWithdrawMethod(null);
                    }}
                    placeholder="Enter amount"
                    min="0"
                    data-testid="input-withdraw-amount"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  Balance: ${parseFloat(userBalance).toFixed(2)}
                </div>
              </div>
              {withdrawAmount && (
                <p className="text-xs text-muted-foreground mt-2">
                  Available methods: {filteredWithdrawalMethods.length}
                </p>
              )}
            </div>
          </Card>

          {/* Step 2: Select Method */}
          {withdrawAmount && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-semibold">Step 2: Select Withdrawal Method</h2>
              {isLoadingWithdrawalMethods ? (
                <div className="flex items-center justify-center py-8 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <p className="text-muted-foreground">Loading methods...</p>
                </div>
              ) : filteredWithdrawalMethods.length === 0 ? (
                <p className="text-center py-6 text-muted-foreground">No methods available for this amount</p>
              ) : (
                <div className="space-y-3">
                  {filteredWithdrawalMethods.map((method) => (
                    <div
                      key={method.id}
                      onClick={() => setSelectedWithdrawMethod(method)}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedWithdrawMethod?.id === method.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover-elevate'
                      }`}
                      data-testid={`button-withdraw-method-${method.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold">{method.displayName}</h3>
                          <p className="text-sm text-muted-foreground mt-1">{method.description}</p>
                          <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                            <div>Min: ${method.minAmount}</div>
                            <div>Fee: {method.fee}%</div>
                            <div>Speed: {method.processingTime}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Step 3: Withdrawal Address */}
          {selectedWithdrawMethod && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-semibold">Step 3: Destination Address</h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    {selectedWithdrawMethod.addressType} Address
                  </label>
                  <Input
                    type="text"
                    value={withdrawDestination}
                    onChange={(e) => setWithdrawDestination(e.target.value)}
                    placeholder={`Enter your ${selectedWithdrawMethod.addressType} address`}
                    data-testid="input-withdraw-destination"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Double-check your address to avoid losing funds
                  </p>
                </div>

                <div className="pt-4 border-t space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Amount:</span>
                    <span className="font-semibold">${withdrawAmount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Fee ({selectedWithdrawMethod.fee}%):</span>
                    <span>${(parseFloat(withdrawAmount) * selectedWithdrawMethod.fee / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold border-t pt-2">
                    <span>You'll receive:</span>
                    <span>${(parseFloat(withdrawAmount) - parseFloat(withdrawAmount) * selectedWithdrawMethod.fee / 100).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSubmitWithdrawal}
                disabled={submitWithdrawalMutation.isPending}
                className="w-full"
                data-testid="button-submit-withdrawal"
              >
                {submitWithdrawalMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Submit Withdrawal Request
                  </>
                )}
              </Button>
            </Card>
          )}

          {/* Withdrawal History */}
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold">Withdrawal History</h2>
            {isLoadingWithdrawals ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : userWithdrawals.length === 0 ? (
              <p className="text-center py-6 text-muted-foreground">No withdrawals yet</p>
            ) : (
              <div className="space-y-3">
                {/* Pending Withdrawals */}
                {pendingWithdrawals.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Pending ({pendingWithdrawals.length})
                    </p>
                    <div className="space-y-2">
                      {pendingWithdrawals.map((withdrawal) => (
                        <div key={withdrawal.id} className="p-3 border rounded-lg bg-yellow-50/50 dark:bg-yellow-950/20">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">${withdrawal.amount}</p>
                              <p className="text-xs text-muted-foreground">{withdrawal.method}</p>
                            </div>
                            <Badge variant="outline">Pending</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(withdrawal.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Completed Withdrawals */}
                {completedWithdrawals.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      Completed ({completedWithdrawals.length})
                    </p>
                    <div className="space-y-2">
                      {completedWithdrawals.map((withdrawal) => (
                        <div key={withdrawal.id} className="p-3 border rounded-lg bg-green-50/50 dark:bg-green-950/20">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">${withdrawal.amount}</p>
                              <p className="text-xs text-muted-foreground">{withdrawal.method}</p>
                            </div>
                            <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">Completed</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(withdrawal.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rejected Withdrawals */}
                {rejectedWithdrawals.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                      <XCircle className="w-4 h-4" />
                      Rejected ({rejectedWithdrawals.length})
                    </p>
                    <div className="space-y-2">
                      {rejectedWithdrawals.map((withdrawal) => (
                        <div key={withdrawal.id} className="p-3 border rounded-lg bg-red-50/50 dark:bg-red-950/20">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">${withdrawal.amount}</p>
                              <p className="text-xs text-muted-foreground">{withdrawal.method}</p>
                            </div>
                            <Badge variant="outline" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">Rejected</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(withdrawal.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
