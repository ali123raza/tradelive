import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Eye, UserX } from "lucide-react";

interface User {
  id: string;
  username: string;
  email: string;
  balance: number;
  totalTrades: number;
  winRate: number;
  kycVerified: boolean;
}

interface UserManagementTableProps {
  users: User[];
  onToggleKyc?: (userId: string, verified: boolean) => void;
  onViewUser?: (userId: string) => void;
  onBanUser?: (userId: string) => void;
}

export default function UserManagementTable({ users, onToggleKyc, onViewUser, onBanUser }: UserManagementTableProps) {
  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead className="text-right">Trades</TableHead>
            <TableHead className="text-right">Win Rate</TableHead>
            <TableHead className="text-center">KYC</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
              <TableCell>
                <div>
                  <p className="font-medium">{user.username}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </TableCell>
              <TableCell className="text-right font-mono">
                ${user.balance.toLocaleString()}
              </TableCell>
              <TableCell className="text-right">{user.totalTrades}</TableCell>
              <TableCell className="text-right">
                <Badge variant={user.winRate >= 50 ? "default" : "secondary"}>
                  {user.winRate}%
                </Badge>
              </TableCell>
              <TableCell className="text-center">
                <Switch
                  checked={user.kycVerified}
                  onCheckedChange={(checked) => onToggleKyc?.(user.id, checked)}
                  data-testid={`switch-kyc-${user.id}`}
                />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onViewUser?.(user.id)}
                    data-testid={`button-view-${user.id}`}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onBanUser?.(user.id)}
                    data-testid={`button-ban-${user.id}`}
                  >
                    <UserX className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
