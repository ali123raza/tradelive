import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Send, User } from "lucide-react";

interface SupportSettings {
  id: string;
  tawkLink: string;
  whatsappNumber: string;
  telegramUsername: string;
}

export default function CustomerSupport() {
  const { data: settings } = useQuery<SupportSettings>({
    queryKey: ["/api/support/settings"],
    queryFn: async () => {
      const res = await fetch("/api/support/settings");
      if (!res.ok) throw new Error("Failed to fetch support settings");
      return res.json();
    },
  });

  const handleTawk = () => {
    if (settings?.tawkLink) {
      window.open(settings.tawkLink, "_blank");
    }
  };

  const handleWhatsapp = () => {
    if (settings?.whatsappNumber) {
      const number = settings.whatsappNumber.replace(/\D/g, "");
      window.open(`https://wa.me/${number}`, "_blank");
    }
  };

  const handleTelegram = () => {
    if (settings?.telegramUsername) {
      window.open(`https://t.me/${settings.telegramUsername}`, "_blank");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Customer Support</h1>
        <p className="text-muted-foreground">Get help through your preferred channel</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              WhatsApp
            </CardTitle>
            <CardDescription>Message us on WhatsApp</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleWhatsapp} className="w-full">
              <Send className="w-4 h-4 mr-2" />
              Open WhatsApp
            </Button>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              Telegram
            </CardTitle>
            <CardDescription>Chat on Telegram</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleTelegram} className="w-full">
              <Send className="w-4 h-4 mr-2" />
              Open Telegram
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
