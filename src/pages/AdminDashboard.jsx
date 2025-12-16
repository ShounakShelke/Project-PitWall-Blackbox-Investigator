import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  Eye
} from "lucide-react";

const AdminDashboard = () => {
  const [searchQuery, setSearchQuery] = useState("");

  // Mock data for demonstration
  const stats = [
    { label: "Total Authorities", value: "24", icon: Users, trend: "+3 this week" },
    { label: "Pending Approvals", value: "5", icon: Clock, trend: "Requires action" },
    { label: "Investigations", value: "156", icon: FileSearch, trend: "+12 this month" },
    { label: "Anomalies Detected", value: "47", icon: AlertTriangle, trend: "Across all cases" }
  ];

  const pendingApprovals = [
    { id: 1, name: "Dr. Sarah Mitchell", email: "sarah.mitchell@aviation.gov", organization: "NTSB", date: "2025-12-14" },
    { id: 2, name: "Capt. James Rodriguez", email: "j.rodriguez@faa.gov", organization: "FAA", date: "2025-12-15" },
    { id: 3, name: "Dr. Emily Chen", email: "e.chen@dgca.in", organization: "DGCA India", date: "2025-12-15" },
    { id: 4, name: "Mark Thompson", email: "m.thompson@easa.eu", organization: "EASA", date: "2025-12-16" },
    { id: 5, name: "Anna Kowalski", email: "a.kowalski@ulc.gov.pl", organization: "ULC Poland", date: "2025-12-16" }
  ];

  const recentActivity = [
    { action: "New investigation started", user: "Dr. John Smith", time: "2 hours ago", type: "investigation" },
    { action: "Authority approved", user: "Admin", time: "5 hours ago", type: "approval" },
    { action: "Report exported", user: "Sarah Connor", time: "1 day ago", type: "report" },
    { action: "Anomaly flagged", user: "System", time: "1 day ago", type: "anomaly" },
    { action: "New registration", user: "Dr. Emily Chen", time: "2 days ago", type: "registration" }
  ];

  const authorities = [
    { id: 1, name: "Dr. John Smith", email: "j.smith@ntsb.gov", status: "active", investigations: 23 },
    { id: 2, name: "Sarah Connor", email: "s.connor@faa.gov", status: "active", investigations: 18 },
    { id: 3, name: "Michael Brown", email: "m.brown@dgca.in", status: "inactive", investigations: 12 },
    { id: 4, name: "Lisa Wang", email: "l.wang@caac.gov.cn", status: "active", investigations: 31 }
  ];

  const handleApprove = (id) => {
    console.log("Approved:", id);
  };

  const handleReject = (id) => {
    console.log("Rejected:", id);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-navy text-navy-foreground border-b border-sidebar-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <Plane className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <span className="font-bold text-lg">AeroInvestigator</span>
                <Badge variant="secondary" className="ml-2 text-xs">Admin</Badge>
              </div>
            </Link>

            <div className="flex items-center gap-4">
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64 bg-sidebar-accent border-sidebar-border text-navy-foreground placeholder:text-muted-foreground"
                />
              </div>
              <Button variant="ghost" size="icon" asChild>
                <Link to="/">
                  <LogOut className="w-5 h-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage authorities and monitor system activity</p>
        </div>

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
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-warning" />
                  Pending Authority Approvals
                </CardTitle>
                <CardDescription>Review and approve new investigator registrations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {pendingApprovals.map((user) => (
                    <div 
                      key={user.id} 
                      className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-primary font-semibold">
                            {user.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{user.name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">{user.organization}</Badge>
                            <span className="text-xs text-muted-foreground">{user.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          size="sm" 
                          onClick={() => handleApprove(user.id)}
                          className="bg-success hover:bg-success/90"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleReject(user.id)}
                          className="text-danger border-danger/30 hover:bg-danger/10"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Registered Authorities */}
            <Card className="mt-8">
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
                      {authorities.map((auth) => (
                        <tr key={auth.id} className="border-b border-border/50">
                          <td className="py-3 px-2 font-medium">{auth.name}</td>
                          <td className="py-3 px-2 text-muted-foreground">{auth.email}</td>
                          <td className="py-3 px-2">
                            <Badge className={auth.status === "active" ? "badge-approved" : "badge-pending"}>
                              {auth.status}
                            </Badge>
                          </td>
                          <td className="py-3 px-2">{auth.investigations}</td>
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
          <div>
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
            <Card className="mt-6">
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
      </main>
    </div>
  );
};

export default AdminDashboard;
