import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface SupportSettings {
  id: string;
  tawkLink: string;
  whatsappNumber: string;
  telegramUsername: string;
}

export default function AdminSupportConfig() {
  const { toast } = useToast();
  const [formData, setFormData] = useState<Partial<SupportSettings>>({
    tawkLink: "",
    whatsappNumber: "",
    telegramUsername: "",
  });

  const { data: settings, isLoading } = useQuery<SupportSettings>({
    queryKey: ["/api/support/settings"],
    queryFn: async () => {
      const res = await fetch("/api/support/settings");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        tawkLink: settings.tawkLink || "",
        whatsappNumber: settings.whatsappNumber || "",
        telegramUsername: settings.telegramUsername || "",
      });
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<SupportSettings>) => {
      const res = await fetch("/api/admin/support/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Settings updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/support/settings"] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) return <AdminLayoutWrapper><div className="p-8">Loading...</div></AdminLayoutWrapper>;

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Support Configuration</h1>
          <p className="text-muted-foreground">Manage customer support channels</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Support Channels</CardTitle>
            <CardDescription>Configure support links and contacts</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Tawk Link</label>
                <Input
                  value={formData.tawkLink || ""}
                  onChange={(e) => setFormData({ ...formData, tawkLink: e.target.value })}
                  placeholder="https://tawk.to/..."
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">WhatsApp Number</label>
                <Input
                  value={formData.whatsappNumber || ""}
                  onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                  placeholder="+1234567890 or 1234567890"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Telegram Username</label>
                <Input
                  value={formData.telegramUsername || ""}
                  onChange={(e) => setFormData({ ...formData, telegramUsername: e.target.value })}
                  placeholder="username (without @)"
                  className="mt-1"
                />
              </div>

              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
