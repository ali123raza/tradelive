import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";

interface AdminControlPanelProps {
  initialPayout?: number;
  onSave?: (payout: number) => void;
}

export default function AdminControlPanel({ 
  initialPayout = 85,
  onSave 
}: AdminControlPanelProps) {
  const [payout, setPayout] = useState(initialPayout);

  useEffect(() => {
    setPayout(initialPayout);
  }, [initialPayout]);

  const handleSave = () => {
    console.log('Saving payout settings:', { payout });
    onSave?.(payout);
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-6">Platform Controls</h3>
      
      <div className="space-y-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium">Default Payout Percentage</label>
            <span className="text-2xl font-bold text-primary" data-testid="text-payout">
              {payout}%
            </span>
          </div>
          <Slider
            value={[payout]}
            onValueChange={(value) => setPayout(value[0])}
            min={0}
            max={100}
            step={1}
            className="mb-2"
            data-testid="slider-payout"
          />
          <p className="text-xs text-muted-foreground">
            Default percentage returned on winning trades (can be customized per coin)
          </p>
        </div>

        <Button onClick={handleSave} className="w-full" data-testid="button-save-settings">
          Save Settings
        </Button>
      </div>
    </Card>
  );
}
