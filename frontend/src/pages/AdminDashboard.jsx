import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import {
  Plane,
  Users,
  FileSearch,
  BarChart3,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  LogOut,
  AlertTriangle,
  TrendingUp,
  Activity,
  Eye,
  Home,
  Settings,
  ChevronLeft,
  ChevronRight,
  Book,
  Upload
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

const AdminDashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [approvalDialog, setApprovalDialog] = useState({ open: false, user: null, action: null });
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const { user, logout, pendingApprovals, registeredUsers, approveUser, rejectUser } = useAuth();

  const stats = [
    { label: "Total Authorities", value: registeredUsers.length.toString(), icon: Users, trend: `${pendingApprovals.length} pending` },
    { label: "Pending Approvals", value: pendingApprovals.length.toString(), icon: Clock, trend: "Requires action" },
    { label: "Investigations", value: "156", icon: FileSearch, trend: "+12 this month" },
    { label: "Anomalies Detected", value: "47", icon: AlertTriangle, trend: "Across all cases" }
  ];

  // Dynamic Recent Activity
  const recentActivity = [
    { action: "New investigation started", user: user?.name || "Investigator", time: "Just now", type: "investigation" },
    { action: "Authority approved", user: "System Admin", time: "1 hour ago", type: "approval" },
    ...(registeredUsers.slice(0, 2).map((u, i) => ({
        action: i % 2 === 0 ? "Report exported" : "Anomaly flagged",
        user: u.name,
        time: `${i + 2} hours ago`,
        type: i % 2 === 0 ? "report" : "anomaly"
    })))
  ];
  if (recentActivity.length < 5) {
      recentActivity.push({ action: "New registration", user: "New User", time: "1 day ago", type: "registration" });
  }

  const handleApprove = (pendingUser) => {
    setApprovalDialog({ open: true, user: pendingUser, action: 'approve' });
  };

  const handleReject = (pendingUser) => {
    setApprovalDialog({ open: true, user: pendingUser, action: 'reject' });
  };

  const confirmAction = () => {
    if (approvalDialog.action === 'approve') {
      approveUser(approvalDialog.user.id);
      toast({
        title: "User Approved",
        description: `${approvalDialog.user.name} has been approved and can now access the system.`
      });
    } else {
      rejectUser(approvalDialog.user.id);
      toast({
        title: "User Rejected",
        description: `${approvalDialog.user.name}'s registration has been rejected.`
      });
    }
    setApprovalDialog({ open: false, user: null, action: null });
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const filteredPending = pendingApprovals.filter(u => 
    (u.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.organization || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAuthorities = registeredUsers.filter(u => 
    (u.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside 
        className={`bg-navy text-navy-foreground flex flex-col transition-all duration-300 fixed left-0 top-0 bottom-0 z-40 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border shrink-0">
          {!sidebarCollapsed && (
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Plane className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <span className="font-semibold text-sm">AeroInvestigator</span>
                <Badge variant="secondary" className="ml-1 text-[10px] px-1">Admin</Badge>
              </div>
            </Link>
          )}
          {sidebarCollapsed && (
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mx-auto">
              <Plane className="w-4 h-4 text-primary-foreground" />
            </div>
          )}
        </div>

        {/* Toggle Button */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors z-50"
        >
          {sidebarCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>

        {/* Navigation */}
        <ScrollArea className="flex-1 px-3 py-4">
          <div className="space-y-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to="/admin"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg bg-sidebar-accent text-sidebar-accent-foreground ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <BarChart3 className="w-4 h-4" />
                  {!sidebarCollapsed && <span className="text-sm">Dashboard</span>}
                </Link>
              </TooltipTrigger>
              {sidebarCollapsed && <TooltipContent side="right">Dashboard</TooltipContent>}
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to="/manuals"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <Upload className="w-4 h-4" />
                  {!sidebarCollapsed && <span className="text-sm">Upload Manuals</span>}
                </Link>
              </TooltipTrigger>
              {sidebarCollapsed && <TooltipContent side="right">Upload Manuals</TooltipContent>}
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to="/settings"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <Settings className="w-4 h-4" />
                  {!sidebarCollapsed && <span className="text-sm">Settings</span>}
                </Link>
              </TooltipTrigger>
              {sidebarCollapsed && <TooltipContent side="right">Settings</TooltipContent>}
            </Tooltip>
          </div>
        </ScrollArea>

        {/* User Info & Logout */}
        <div className="border-t border-sidebar-border p-3 space-y-1 shrink-0">
          {!sidebarCollapsed && user && (
            <div className="px-3 py-2 mb-2">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-sidebar-foreground/50 truncate">{user.email}</p>
            </div>
          )}
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
              >
                <Home className="w-4 h-4" />
                {!sidebarCollapsed && <span className="text-sm">Home</span>}
              </Link>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">Home</TooltipContent>}
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleLogout}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
              >
                <LogOut className="w-4 h-4" />
                {!sidebarCollapsed && <span className="text-sm">Logout</span>}
              </button>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">Logout</TooltipContent>}
          </Tooltip>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        {/* Header */}
        <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-background sticky top-0 z-30">
          <div>
            <h1 className="text-xl font-bold">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">Manage authorities and monitor system activity</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </header>

        <div className="p-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat) => (
              <Card key={stat.label} className="hover-lift">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                      <p className="text-3xl font-bold">{stat.value}</p>
                      <p className="text-xs text-muted-foreground mt-1">{stat.trend}</p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <stat.icon className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Pending Approvals */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-warning" />
                    Pending Authority Approvals
                    {pendingApprovals.length > 0 && (
                      <Badge className="bg-warning/10 text-warning border-warning/20">
                        {pendingApprovals.length}
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>Review and approve new investigator registrations</CardDescription>
                </CardHeader>
                <CardContent>
                  {filteredPending.length === 0 ? (
                    <div className="text-center py-8">
                      <CheckCircle className="w-12 h-12 text-success mx-auto mb-3" />
                      <p className="text-muted-foreground">No pending approvals</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredPending.map((pendingUser) => (
                        <div 
                          key={pendingUser.id} 
                          className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border animate-fade-in"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-primary font-semibold">
                                {pendingUser.name.split(' ').map(n => n[0]).join('')}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium">{pendingUser.name}</p>
                              <p className="text-sm text-muted-foreground">{pendingUser.email}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">{pendingUser.organization}</Badge>
                                <span className="text-xs text-muted-foreground">{pendingUser.date}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              size="sm" 
                              onClick={() => handleApprove(pendingUser)}
                              className="bg-success hover:bg-success/90"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleReject(pendingUser)}
                              className="text-danger border-danger/30 hover:bg-danger/10"
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Registered Authorities */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Registered Authorities
                  </CardTitle>
                  <CardDescription>All approved investigators in the system</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Name</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Email</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Status</th>
                          <th className="text-left py-3 px-2 text-sm font-medium text-muted-foreground">Investigations</th>
                          <th className="text-right py-3 px-2 text-sm font-medium text-muted-foreground">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAuthorities.map((auth) => (
                          <tr key={auth.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                            <td className="py-3 px-2 font-medium">{auth.name}</td>
                            <td className="py-3 px-2 text-muted-foreground">{auth.email}</td>
                            <td className="py-3 px-2">
                              <Badge className={auth.status === "active" ? "badge-approved" : "badge-pending"}>
                                {auth.status || "active"}
                              </Badge>
                            </td>
                            <td className="py-3 px-2">{auth.investigations || 0}</td>
                            <td className="py-3 px-2 text-right">
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity Sidebar */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-primary" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-2 ${
                          activity.type === "investigation" ? "bg-primary" :
                          activity.type === "approval" ? "bg-success" :
                          activity.type === "anomaly" ? "bg-anomaly" :
                          activity.type === "report" ? "bg-chart-altitude" :
                          "bg-muted-foreground"
                        }`} />
                        <div>
                          <p className="text-sm font-medium">{activity.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {activity.user} • {activity.time}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* System Stats */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    System Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Avg Response Time</span>
                      <span className="font-semibold">1.2s</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Retrieval Precision</span>
                      <span className="font-semibold">94.2%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Common Anomaly</span>
                      <span className="font-semibold">Stall Warning</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Reports Generated</span>
                      <span className="font-semibold">89 this month</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      {/* Approval Dialog */}
      <AlertDialog open={approvalDialog.open} onOpenChange={(open) => setApprovalDialog({ ...approvalDialog, open })}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {approvalDialog.action === 'approve' ? 'Approve User' : 'Reject User'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {approvalDialog.action === 'approve' 
                ? `Are you sure you want to approve ${approvalDialog.user?.name}? They will gain access to the investigation system.`
                : `Are you sure you want to reject ${approvalDialog.user?.name}'s registration? This action cannot be undone.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmAction}
              className={approvalDialog.action === 'approve' ? 'bg-success hover:bg-success/90' : 'bg-danger hover:bg-danger/90'}
            >
              {approvalDialog.action === 'approve' ? 'Approve' : 'Reject'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;
