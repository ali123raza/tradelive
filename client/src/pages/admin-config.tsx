import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { Plus, Edit, Trash2, Clock, TrendingUp, DollarSign } from "lucide-react";
import { useLocation } from "wouter";

interface CryptoPair {
  id: string;
  symbol: string;
  displayName: string;
  enabled: boolean;
  minTradeAmount: string;
  maxTradeAmount: string;
  winRatePercent: number;
  payoutPercentage: number;
  logo?: string;
}

interface PlatformConfig {
  globalMinTradeAmount: string;
  globalMaxTradeAmount: string;
  globalWinRatePercent: number;
  globalPayoutPercentage: number;
  tradingStartHour: number;
  tradingEndHour: number;
}

export default function AdminConfig() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const [isAddPairOpen, setIsAddPairOpen] = useState(false);
  const [isEditConfigOpen, setIsEditConfigOpen] = useState(false);
  const [isEditPairOpen, setIsEditPairOpen] = useState(false);
  const [editingPair, setEditingPair] = useState<CryptoPair | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [formData, setFormData] = useState({
    symbol: "",
    displayName: "",
    minTradeAmount: "1",
    maxTradeAmount: "10000",
    payoutPercentage: "85",
  });

  const [editFormData, setEditFormData] = useState({
    minTradeAmount: "1",
    maxTradeAmount: "10000",
    payoutPercentage: "85",
  });

  const [configData, setConfigData] = useState<PlatformConfig>({
    globalMinTradeAmount: "1",
    globalMaxTradeAmount: "50000",
    globalWinRatePercent: 0,
    globalPayoutPercentage: 85,
    tradingStartHour: 0,
    tradingEndHour: 24,
  });

  const { data: pairs = [], refetch: refetchPairs } = useQuery<CryptoPair[]>({
    queryKey: ["/api/admin/crypto-pairs"],
    queryFn: async () => {
      const res = await fetch("/api/admin/crypto-pairs");
      if (!res.ok) throw new Error("Failed to fetch pairs");
      return res.json();
    },
  });

  const { data: config } = useQuery<PlatformConfig>({
    queryKey: ["/api/admin/platform-config"],
    queryFn: async () => {
      const res = await fetch("/api/admin/platform-config");
      if (!res.ok) throw new Error("Failed to fetch config");
      const data = await res.json();
      setConfigData({
        globalMinTradeAmount: data.globalMinTradeAmount || "1",
        globalMaxTradeAmount: data.globalMaxTradeAmount || "50000",
        globalWinRatePercent: data.globalWinRatePercent || 42,
        globalPayoutPercentage: data.globalPayoutPercentage || 85,
        tradingStartHour: data.tradingStartHour || 0,
        tradingEndHour: data.tradingEndHour || 24,
      });
      return data;
    },
  });

  const addPairMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/crypto-pairs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: formData.symbol,
          displayName: formData.displayName,
          baseSymbol: formData.symbol.split("/")[0],
          quoteSymbol: "USDT",
          currentPrice: "0",
          minPrice: "0",
          maxPrice: "0",
          coinGeckoId: formData.symbol.split("/")[0].toLowerCase(),
          minTradeAmount: formData.minTradeAmount,
          maxTradeAmount: formData.maxTradeAmount,
          payoutPercentage: parseInt(formData.payoutPercentage),
          logo: selectedFile ? "uploaded" : undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to add pair");
      try {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      } catch (e) {
        return {};
      }
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Crypto pair added" });
      setIsAddPairOpen(false);
      setSelectedFile(null);
      setFormData({
        symbol: "",
        displayName: "",
        minTradeAmount: "1",
        maxTradeAmount: "10000",
        payoutPercentage: "85",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      }, 100);
    },
    onError: (error) => toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to add pair", variant: "destructive" }),
  });

  const updateConfigMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/platform-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(configData),
      });
      if (!res.ok) throw new Error("Failed to update config");
      try {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      } catch (e) {
        return {};
      }
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Platform configuration updated" });
      setIsEditConfigOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/platform-config"] });
    },
    onError: (error) => toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to update config", variant: "destructive" }),
  });

  const deletePairMutation = useMutation({
    mutationFn: async (pairId: string) => {
      const res = await fetch(`/api/admin/crypto-pairs/${pairId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete pair");
      try {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      } catch (e) {
        return {};
      }
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Crypto pair removed" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      }, 100);
    },
    onError: (error) => toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to delete pair", variant: "destructive" }),
  });

  const updatePairMutation = useMutation({
    mutationFn: async () => {
      if (!editingPair) throw new Error("No pair selected");
      const res = await fetch(`/api/admin/crypto-pairs/${editingPair.symbol}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          minTradeAmount: editFormData.minTradeAmount,
          maxTradeAmount: editFormData.maxTradeAmount,
          payoutPercentage: parseInt(editFormData.payoutPercentage),
        }),
      });
      if (!res.ok) throw new Error("Failed to update pair");
      try {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      } catch (e) {
        return {};
      }
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Crypto pair updated" });
      setIsEditPairOpen(false);
      setEditingPair(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      }, 100);
    },
    onError: (error) => toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to update pair", variant: "destructive" }),
  });

  const bulkUpdatePayoutMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/crypto-pairs/bulk-update-payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutPercentage: config?.globalPayoutPercentage || 85 }),
      });
      if (!res.ok) throw new Error("Failed to bulk update payouts");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: `Updated all coins to ${config?.globalPayoutPercentage}%` });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: ["/api/admin/crypto-pairs"], exact: true });
      }, 100);
    },
    onError: (error) => toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to bulk update", variant: "destructive" }),
  });

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Platform Configuration</h1>
          <p className="text-muted-foreground">Manage crypto pairs and trading parameters</p>
        </div>

      {/* Global Trading Configuration */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl md:text-2xl">Global Trading Configuration</CardTitle>
            <CardDescription className="text-xs md:text-sm">Configure global trade limits, win rates, and payouts</CardDescription>
          </div>
          <Dialog open={isEditConfigOpen} onOpenChange={setIsEditConfigOpen}>
            <DialogTrigger asChild>
              <Button size="icon" data-testid="button-edit-config">
                <Edit className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Edit Global Configuration</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                  <div>
                    <label className="text-xs md:text-sm font-medium">Min Trade Amount (USDT)</label>
                    <Input
                      type="number"
                      value={configData.globalMinTradeAmount}
                      onChange={(e) => setConfigData({ ...configData, globalMinTradeAmount: e.target.value })}
                      data-testid="input-min-trade"
                    />
                  </div>
                  <div>
                    <label className="text-xs md:text-sm font-medium">Max Trade Amount (USDT)</label>
                    <Input
                      type="number"
                      value={configData.globalMaxTradeAmount}
                      onChange={(e) => setConfigData({ ...configData, globalMaxTradeAmount: e.target.value })}
                      data-testid="input-max-trade"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs md:text-sm font-medium">Global Payout (%)</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={configData.globalPayoutPercentage}
                    onChange={(e) => setConfigData({ ...configData, globalPayoutPercentage: parseInt(e.target.value) })}
                    data-testid="input-payout"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                  <div>
                    <label className="text-xs md:text-sm font-medium">Trading Start Hour (0-23)</label>
                    <Input
                      type="number"
                      min="0"
                      max="23"
                      value={configData.tradingStartHour}
                      onChange={(e) => setConfigData({ ...configData, tradingStartHour: parseInt(e.target.value) })}
                      data-testid="input-start-hour"
                    />
                  </div>
                  <div>
                    <label className="text-xs md:text-sm font-medium">Trading End Hour (0-24)</label>
                    <Input
                      type="number"
                      min="0"
                      max="24"
                      value={configData.tradingEndHour}
                      onChange={(e) => setConfigData({ ...configData, tradingEndHour: parseInt(e.target.value) })}
                      data-testid="input-end-hour"
                    />
                  </div>
                </div>

                <Button
                  onClick={() => updateConfigMutation.mutate()}
                  disabled={updateConfigMutation.isPending}
                  className="w-full"
                >
                  Update Configuration
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Min Trade</p>
            <p className="text-xl font-semibold">${parseFloat(config?.globalMinTradeAmount || "1").toFixed(2)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Max Trade</p>
            <p className="text-xl font-semibold">${parseFloat(config?.globalMaxTradeAmount || "50000").toFixed(2)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Payout</p>
            <p className="text-xl font-semibold">{config?.globalPayoutPercentage || 85}%</p>
          </div>
        </CardContent>
      </Card>

      {/* Crypto Pairs Management */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Crypto Pairs Management</CardTitle>
            <CardDescription>Configure individual trading pairs, limits, and payouts</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => bulkUpdatePayoutMutation.mutate()}
              disabled={bulkUpdatePayoutMutation.isPending}
              size="sm"
              data-testid="button-bulk-update-payout"
            >
              Reset All to {config?.globalPayoutPercentage}%
            </Button>
            <Dialog open={isAddPairOpen} onOpenChange={setIsAddPairOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-pair">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Pair
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Crypto Pair</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Symbol (e.g., BTC/USDT)</label>
                  <Input
                    value={formData.symbol}
                    onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                    placeholder="BTC/USDT"
                    data-testid="input-symbol"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Display Name</label>
                  <Input
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    placeholder="Bitcoin"
                    data-testid="input-display-name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Min Trade</label>
                    <Input
                      type="number"
                      value={formData.minTradeAmount}
                      onChange={(e) => setFormData({ ...formData, minTradeAmount: e.target.value })}
                      data-testid="input-pair-min"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Max Trade</label>
                    <Input
                      type="number"
                      value={formData.maxTradeAmount}
                      onChange={(e) => setFormData({ ...formData, maxTradeAmount: e.target.value })}
                      data-testid="input-pair-max"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Payout (%) - Default: {config?.globalPayoutPercentage || 85}%</label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.payoutPercentage}
                    placeholder={(config?.globalPayoutPercentage || 85).toString()}
                    onChange={(e) => setFormData({ ...formData, payoutPercentage: e.target.value || (config?.globalPayoutPercentage || 85).toString() })}
                    data-testid="input-pair-payout"
                  />
                </div>
                <Button
                  onClick={() => addPairMutation.mutate()}
                  disabled={addPairMutation.isPending || !formData.symbol}
                  className="w-full"
                >
                  Add Crypto Pair
                </Button>
              </div>
            </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pairs.map((pair) => (
              <div key={pair.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900" data-testid={`card-pair-${pair.id}`}>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-semibold">{pair.symbol}</p>
                      <p className="text-sm text-muted-foreground">{pair.displayName}</p>
                    </div>
                    <Badge variant={pair.enabled ? "default" : "secondary"}>
                      {pair.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-4 gap-4 mt-3 text-sm">
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      <span>${parseFloat(pair.minTradeAmount).toFixed(2)} - ${parseFloat(pair.maxTradeAmount).toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>Payout: {pair.payoutPercentage}%</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Dialog open={isEditPairOpen && editingPair?.id === pair.id} onOpenChange={setIsEditPairOpen}>
                    <DialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => {
                          setEditingPair(pair);
                          setEditFormData({
                            minTradeAmount: pair.minTradeAmount,
                            maxTradeAmount: pair.maxTradeAmount,
                            payoutPercentage: pair.payoutPercentage.toString(),
                          });
                        }}
                        data-testid={`button-edit-${pair.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit Crypto Pair - {pair.symbol}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium">Min Trade</label>
                            <Input
                              type="number"
                              value={editFormData.minTradeAmount}
                              onChange={(e) => setEditFormData({ ...editFormData, minTradeAmount: e.target.value })}
                              data-testid="input-edit-pair-min"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">Max Trade</label>
                            <Input
                              type="number"
                              value={editFormData.maxTradeAmount}
                              onChange={(e) => setEditFormData({ ...editFormData, maxTradeAmount: e.target.value })}
                              data-testid="input-edit-pair-max"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Payout (%) - Default: {config?.globalPayoutPercentage}%</label>
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              value={editFormData.payoutPercentage}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditFormData({ ...editFormData, payoutPercentage: val || '0' });
                              }}
                              data-testid="input-edit-pair-payout"
                            />
                            <Button
                              onClick={() => setEditFormData({ ...editFormData, payoutPercentage: (config?.globalPayoutPercentage || 85).toString() })}
                              variant="outline"
                              size="sm"
                              data-testid="button-reset-to-default-payout"
                            >
                              Reset
                            </Button>
                          </div>
                        </div>
                        <Button
                          onClick={() => {
                            const payoutVal = parseInt(editFormData.payoutPercentage);
                            if (isNaN(payoutVal) || payoutVal < 0 || payoutVal > 100) {
                              toast({ title: "Error", description: "Payout must be between 0-100", variant: "destructive" });
                              return;
                            }
                            updatePairMutation.mutate();
                          }}
                          disabled={updatePairMutation.isPending}
                          className="w-full"
                          data-testid="button-update-pair"
                        >
                          Update Pair
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button
                    size="icon"
                    variant="destructive"
                    onClick={() => deletePairMutation.mutate(pair.id)}
                    disabled={deletePairMutation.isPending}
                    data-testid={`button-delete-${pair.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            {pairs.length === 0 && (
              <p className="text-center py-8 text-muted-foreground">No crypto pairs configured</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
    </AdminLayoutWrapper>
  );
}
