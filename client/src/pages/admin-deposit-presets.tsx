import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AdminLayoutWrapper } from '@/components/AdminLayoutWrapper';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { queryClient } from '@/lib/queryClient';

interface DepositPreset {
  id: string;
  minAmount: string;
  bonusPercent: number;
  active: boolean;
}

export default function AdminDepositPresets() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingPreset, setEditingPreset] = useState<DepositPreset | null>(null);
  const [formData, setFormData] = useState({ minAmount: '', bonusPercent: '' });

  const { data: presets = [], refetch } = useQuery({
    queryKey: ['/api/admin/deposit-presets'],
    queryFn: async () => {
      const res = await fetch('/api/admin/deposit-presets', { credentials: 'include' });
      if (!res.ok) throw new Error('Failed to fetch presets');
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/admin/deposit-presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          minAmount: formData.minAmount,
          bonusPercent: parseInt(formData.bonusPercent),
        }),
      });
      if (!res.ok) throw new Error('Failed to add preset');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Deposit preset added' });
      setIsAddOpen(false);
      setFormData({ minAmount: '', bonusPercent: '' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/deposit-presets'] });
      refetch();
    },
    onError: () => toast({ title: 'Error', description: 'Failed to add preset', variant: 'destructive' }),
  });

  const editMutation = useMutation({
    mutationFn: async () => {
      if (!editingPreset) throw new Error('No preset selected');
      const res = await fetch(`/api/admin/deposit-presets/${editingPreset.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          minAmount: formData.minAmount,
          bonusPercent: parseInt(formData.bonusPercent),
        }),
      });
      if (!res.ok) throw new Error('Failed to update preset');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Deposit preset updated' });
      setIsEditOpen(false);
      setEditingPreset(null);
      setFormData({ minAmount: '', bonusPercent: '' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/deposit-presets'] });
      refetch();
    },
    onError: () => toast({ title: 'Error', description: 'Failed to update preset', variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (presetId: string) => {
      const res = await fetch(`/api/admin/deposit-presets/${presetId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to delete preset');
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Deposit preset deleted' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/deposit-presets'] });
      refetch();
    },
    onError: () => toast({ title: 'Error', description: 'Failed to delete preset', variant: 'destructive' }),
  });

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Deposit Bonus Presets</h1>
          <p className="text-muted-foreground">Configure automatic bonus tiers for deposits</p>
        </div>

        <div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-preset">
                <Plus className="h-4 w-4 mr-2" />
                Add Preset
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Deposit Bonus Preset</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Minimum Deposit Amount (USDT)</label>
                  <Input
                    type="number"
                    placeholder="e.g., 10"
                    value={formData.minAmount}
                    onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })}
                    data-testid="input-min-amount"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Bonus Percentage (%)</label>
                  <Input
                    type="number"
                    placeholder="e.g., 10"
                    value={formData.bonusPercent}
                    onChange={(e) => setFormData({ ...formData, bonusPercent: e.target.value })}
                    data-testid="input-bonus-percent"
                  />
                </div>
                <Button onClick={() => addMutation.mutate()} className="w-full" disabled={addMutation.isPending}>
                  {addMutation.isPending ? 'Adding...' : 'Add Preset'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4">
          {presets.map((preset: DepositPreset) => (
            <Card key={preset.id} data-testid={`card-preset-${preset.id}`}>
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-lg font-semibold">
                      Deposit ${preset.minAmount} or more
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Get {preset.bonusPercent}% bonus automatically
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Dialog open={isEditOpen && editingPreset?.id === preset.id} onOpenChange={setIsEditOpen}>
                      <DialogTrigger asChild>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => {
                            setEditingPreset(preset);
                            setFormData({
                              minAmount: preset.minAmount,
                              bonusPercent: preset.bonusPercent.toString(),
                            });
                          }}
                          data-testid={`button-edit-preset-${preset.id}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Deposit Bonus Preset</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">Minimum Deposit Amount (USDT)</label>
                            <Input
                              type="number"
                              value={formData.minAmount}
                              onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })}
                              data-testid="input-edit-min-amount"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">Bonus Percentage (%)</label>
                            <Input
                              type="number"
                              value={formData.bonusPercent}
                              onChange={(e) => setFormData({ ...formData, bonusPercent: e.target.value })}
                              data-testid="input-edit-bonus-percent"
                            />
                          </div>
                          <Button onClick={() => editMutation.mutate()} className="w-full" disabled={editMutation.isPending}>
                            {editMutation.isPending ? 'Updating...' : 'Update Preset'}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={() => deleteMutation.mutate(preset.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-preset-${preset.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayoutWrapper>
  );
}
