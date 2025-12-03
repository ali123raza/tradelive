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
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";
import { Plus, Edit, Trash2, DollarSign, Clock } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface DepositMethod {
  id: string;
  name: string;
  displayName: string;
  description: string;
  enabled: boolean;
  currency: string;
  symbol: string;
  exchangeRate: string;
  minAmount: string;
  maxAmount: string;
  processingTime: string;
  fee: string;
  paymentAddressType: string;
  paymentAddress: string;
  icon: string;
  qrCode?: string;
}

export default function AdminDepositMethods() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<DepositMethod | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    displayName: "",
    description: "",
    currency: "USDT",
    symbol: "$",
    exchangeRate: "1",
    minAmount: "1",
    maxAmount: "100000",
    processingTime: "1-2 hours",
    fee: "0",
    paymentAddressType: "",
    paymentAddress: "",
    qrCode: "",
  });

  const { data: methods = [], refetch } = useQuery<DepositMethod[]>({
    queryKey: ["/api/admin/deposit-methods"],
    queryFn: async () => {
      const res = await fetch("/api/admin/deposit-methods");
      if (!res.ok) throw new Error("Failed to fetch deposit methods");
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/deposit-methods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error("Failed to add method");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Deposit method added" });
      setIsAddOpen(false);
      setFormData({ name: "", displayName: "", description: "", currency: "USDT", symbol: "$", exchangeRate: "1", minAmount: "1", maxAmount: "100000", processingTime: "1-2 hours", fee: "0", paymentAddressType: "", paymentAddress: "", qrCode: "" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposit-methods"] });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to add method", variant: "destructive" }),
  });

  const editMutation = useMutation({
    mutationFn: async () => {
      if (!editingMethod) throw new Error("No method selected");
      const res = await fetch(`/api/admin/deposit-methods/${editingMethod.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error("Failed to update method");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Deposit method updated" });
      setIsEditOpen(false);
      setEditingMethod(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposit-methods"] });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to update method", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (methodId: string) => {
      const res = await fetch(`/api/admin/deposit-methods/${methodId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete method");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Deposit method deleted" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/deposit-methods"] });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to delete method", variant: "destructive" }),
  });

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Deposit Methods</h1>
            <p className="text-muted-foreground">Manage available deposit methods</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-method">
                <Plus className="h-4 w-4 mr-2" />
                Add Method
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Deposit Method</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Method name (e.g., bank_transfer)"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  data-testid="input-method-name"
                />
                <Input
                  placeholder="Display name (e.g., Bank Transfer)"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  data-testid="input-display-name"
                />
                <Input
                  placeholder="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  data-testid="input-description"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Currency (e.g., USDT)"
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    data-testid="input-currency"
                  />
                  <Input
                    placeholder="Symbol (e.g., $)"
                    value={formData.symbol}
                    onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                    data-testid="input-symbol"
                  />
                </div>
                <Input
                  type="number"
                  placeholder="Exchange rate (e.g., 1 USD = ?)"
                  step="0.00000001"
                  value={formData.exchangeRate}
                  onChange={(e) => setFormData({ ...formData, exchangeRate: e.target.value })}
                  data-testid="input-exchange-rate"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Min Amount"
                    value={formData.minAmount}
                    onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })}
                    data-testid="input-min-amount"
                  />
                  <Input
                    type="number"
                    placeholder="Max Amount"
                    value={formData.maxAmount}
                    onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })}
                    data-testid="input-max-amount"
                  />
                </div>
                <Input
                  placeholder="Processing time (e.g., 1-2 hours)"
                  value={formData.processingTime}
                  onChange={(e) => setFormData({ ...formData, processingTime: e.target.value })}
                  data-testid="input-processing-time"
                />
                <Input
                  type="number"
                  placeholder="Fee %"
                  value={formData.fee}
                  onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
                  data-testid="input-fee"
                />
                <Input
                  placeholder="Payment Address Type (e.g., USDT (TRC 20) Address)"
                  value={formData.paymentAddressType}
                  onChange={(e) => setFormData({ ...formData, paymentAddressType: e.target.value })}
                  data-testid="input-payment-address-type"
                />
                <Input
                  placeholder="Payment Address (or payment details here)"
                  value={formData.paymentAddress}
                  onChange={(e) => setFormData({ ...formData, paymentAddress: e.target.value })}
                  data-testid="input-payment-address"
                />
                <div>
                  <label className="text-sm font-medium">QR Code Image</label>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          setFormData({ ...formData, qrCode: event.target?.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    data-testid="input-qr-code"
                    className="mt-1"
                  />
                </div>
                <Button onClick={() => addMutation.mutate()} className="w-full">Add Method</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-3">
          {methods.map((method) => (
            <Card key={method.id} data-testid={`card-method-${method.id}`}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <p className="font-semibold">{method.displayName}</p>
                      <Badge variant={method.enabled ? "default" : "secondary"}>
                        {method.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{method.description}</p>
                    {method.qrCode && (
                      <div className="mb-3">
                        <img src={method.qrCode} alt="QR Code" className="h-20 w-20 border border-muted-foreground rounded" data-testid={`img-qr-${method.id}`} />
                      </div>
                    )}
                    <div className="grid grid-cols-4 gap-4 text-sm">
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        <span>${parseFloat(method.minAmount).toFixed(2)} - ${parseFloat(method.maxAmount).toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{method.processingTime}</span>
                      </div>
                      <div>Fee: {method.fee}%</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Dialog open={isEditOpen && editingMethod?.id === method.id} onOpenChange={setIsEditOpen}>
                      <DialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => {
                            setEditingMethod(method);
                            setFormData({
                              name: method.name,
                              displayName: method.displayName,
                              description: method.description,
                              currency: method.currency || "USDT",
                              symbol: method.symbol || "$",
                              exchangeRate: method.exchangeRate || "1",
                              minAmount: method.minAmount,
                              maxAmount: method.maxAmount,
                              processingTime: method.processingTime,
                              fee: method.fee,
                              paymentAddressType: method.paymentAddressType || "",
                              paymentAddress: method.paymentAddress || "",
                              qrCode: method.qrCode || "",
                            });
                          }}
                          data-testid={`button-edit-${method.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Deposit Method</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <Input value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} placeholder="Display name" />
                          <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Description" />
                          <div className="grid grid-cols-2 gap-2">
                            <Input value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} placeholder="Currency" />
                            <Input value={formData.symbol} onChange={(e) => setFormData({ ...formData, symbol: e.target.value })} placeholder="Symbol" />
                          </div>
                          <Input type="number" step="0.00000001" value={formData.exchangeRate} onChange={(e) => setFormData({ ...formData, exchangeRate: e.target.value })} placeholder="Exchange rate" />
                          <div className="grid grid-cols-2 gap-2">
                            <Input type="number" value={formData.minAmount} onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })} placeholder="Min Amount" />
                            <Input type="number" value={formData.maxAmount} onChange={(e) => setFormData({ ...formData, maxAmount: e.target.value })} placeholder="Max Amount" />
                          </div>
                          <Input value={formData.processingTime} onChange={(e) => setFormData({ ...formData, processingTime: e.target.value })} placeholder="Processing time" />
                          <Input type="number" value={formData.fee} onChange={(e) => setFormData({ ...formData, fee: e.target.value })} placeholder="Fee %" />
                          <Input value={formData.paymentAddressType} onChange={(e) => setFormData({ ...formData, paymentAddressType: e.target.value })} placeholder="Payment Address Type" />
                          <Input value={formData.paymentAddress} onChange={(e) => setFormData({ ...formData, paymentAddress: e.target.value })} placeholder="Payment Address" />
                          <div>
                            <label className="text-sm font-medium">QR Code Image</label>
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    setFormData({ ...formData, qrCode: event.target?.result as string });
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className="mt-1"
                            />
                          </div>
                          <Button onClick={() => editMutation.mutate()} className="w-full">Update Method</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={() => deleteMutation.mutate(method.id)}
                      data-testid={`button-delete-${method.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {methods.length === 0 && (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No deposit methods configured</p>
            </Card>
          )}
        </div>
      </div>
    </AdminLayoutWrapper>
  );
}
