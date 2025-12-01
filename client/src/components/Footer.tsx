import { Mail, ExternalLink } from "lucide-react";
import { useState, useEffect } from "react";

interface SystemConfig {
  siteName?: string;
  footerText?: string;
  contactEmail?: string;
  supportUrl?: string;
  termsUrl?: string;
  privacyUrl?: string;
}

export default function Footer() {
  const [config, setConfig] = useState<SystemConfig>({
    siteName: 'TradeLive',
    footerText: 'TradeLive © 2025 - Educational Purpose Only',
    contactEmail: 'support@tradelive.us',
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/system-config');
        if (res.ok) {
          const data = await res.json();
          setConfig(data);
        }
      } catch (error) {
        console.error('Failed to load system config');
      }
    };
    fetchConfig();
  }, []);

  return (
    <footer className="bg-card border-t border-card-border py-6 px-4">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <h3 className="font-semibold mb-2">About</h3>
            <p className="text-sm text-muted-foreground">{config.siteName}</p>
          </div>
          
          {config.supportUrl && (
            <div>
              <h3 className="font-semibold mb-2">Support</h3>
              <a href={config.supportUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                <ExternalLink className="w-3 h-3" /> Help Center
              </a>
            </div>
          )}
          
          {config.termsUrl && (
            <div>
              <h3 className="font-semibold mb-2">Legal</h3>
              <a href={config.termsUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                <ExternalLink className="w-3 h-3" /> Terms
              </a>
            </div>
          )}
          
          {config.contactEmail && (
            <div>
              <h3 className="font-semibold mb-2">Contact</h3>
              <a href={`mailto:${config.contactEmail}`} className="text-sm text-primary hover:underline flex items-center gap-1">
                <Mail className="w-3 h-3" /> Email
              </a>
            </div>
          )}
        </div>

        {config.privacyUrl && (
          <div className="pt-4 border-t border-card-border">
            <a href={config.privacyUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-primary">
              Privacy Policy
            </a>
          </div>
        )}

        <div className="pt-4 border-t border-card-border text-center text-xs text-muted-foreground">
          <p>{config.footerText}</p>
        </div>
      </div>
    </footer>
  );
}
