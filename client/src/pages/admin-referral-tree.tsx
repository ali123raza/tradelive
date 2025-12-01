import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Users, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { AdminLayoutWrapper } from "@/components/AdminLayoutWrapper";

interface TreeNode {
  id: string;
  username: string;
  email: string;
  totalReferrals: number;
  children: TreeNode[];
}

function TreeNodeComponent({ node, level = 0 }: { node: TreeNode; level?: number }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 p-3 border rounded-lg hover:bg-muted/50" style={{ paddingLeft: `${level * 24 + 12}px` }}>
        {hasChildren && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-0 hover:bg-accent rounded transition-colors"
            data-testid={`button-expand-${node.id}`}
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        )}
        {!hasChildren && <div className="w-4" />}
        
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm" data-testid={`text-username-${node.id}`}>{node.username}</p>
          <p className="text-xs text-muted-foreground truncate">{node.email}</p>
        </div>
        
        {node.totalReferrals > 0 && (
          <div className="flex items-center gap-1 bg-primary/10 px-2 py-1 rounded text-xs font-medium">
            <Users className="h-3 w-3" />
            {node.totalReferrals}
          </div>
        )}
      </div>

      {expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <TreeNodeComponent key={child.id} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminReferralTree({ userId }: { userId: string }) {
  const [, setLocation] = useLocation();
  const { data: treeData, isLoading } = useQuery<TreeNode>({
    queryKey: [`/api/admin/users/${userId}/referral-tree`],
    queryFn: async () => {
      const res = await fetch(`/api/admin/users/${userId}/referral-tree`);
      if (!res.ok) throw new Error("Failed to fetch referral tree");
      return res.json();
    },
  });

  const countTotalReferrals = (node: TreeNode): number => {
    let total = node.children.length;
    for (const child of node.children) {
      total += countTotalReferrals(child);
    }
    return total;
  };

  const totalReferrals = treeData ? countTotalReferrals(treeData) : 0;

  return (
    <AdminLayoutWrapper>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/admin/users")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold mb-2">Referral Network</h1>
            <p className="text-muted-foreground">View user's referral tree hierarchy</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Network Size</p>
                  <p className="text-2xl font-bold mt-1">{totalReferrals}</p>
                </div>
                <Users className="h-8 w-8 text-primary opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div>
                <p className="text-sm text-muted-foreground">Tree Depth Levels</p>
                <p className="text-2xl font-bold mt-1">Multi-Level</p>
                <p className="text-xs text-muted-foreground mt-2">Click nodes to expand/collapse</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>User Referral Network</CardTitle>
            <CardDescription>Hierarchical view of this user's referral structure</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-center py-8 text-muted-foreground">Loading tree...</p>
            ) : treeData ? (
              <div className="space-y-2">
                <TreeNodeComponent node={treeData} />
              </div>
            ) : (
              <p className="text-center py-8 text-muted-foreground">No referral data available</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayoutWrapper>
  );
}
