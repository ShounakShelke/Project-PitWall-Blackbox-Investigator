import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { useInvestigation } from "@/contexts/InvestigationContext";
import {
  Plane,
  Send,
  Plus,
  MessageSquare,
  Upload,
  FileText,
  Settings,
  LogOut,
  Book,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Copy,
  ExternalLink,
  User,
  Bot,
  Trash2,
  MoreVertical
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

// Mock AI responses
const AI_RESPONSES = [
  {
    content: "I've analyzed the query. Based on the flight data recorder information and cross-referencing with the aircraft manual database, here's what I found:\n\n**Analysis Summary:**\n\nThe flight parameters indicate normal operation within the specified envelope. No significant anomalies detected in the queried timeframe.\n\nWould you like me to:\n1. Generate a detailed timeline of events\n2. Compare with similar historic patterns\n3. Export findings to a report",
    citations: [
      { source: "Boeing 737 FCOM", section: "Chapter 8 - Flight Controls", page: "8-42" }
    ]
  },
  {
    content: "Based on my analysis of the FDR data and comparison with aircraft operational limits:\n\n**Key Findings:**\n\n1. **Speed Profile**: Indicated airspeed remained within normal range throughout the incident window\n\n2. **Altitude Tracking**: Aircraft maintained FL350 with minimal deviation (±50ft)\n\n3. **Engine Parameters**: Both engines showing nominal N1 values\n\n**Recommendation:** Further investigation into the AoA sensor calibration data is advised.",
    citations: [
      { source: "A320 Flight Manual", section: "Section 2.1 - Normal Operations", page: "112" },
      { source: "Historic Case DB", reference: "Similar sensor patterns", similarity: "72%" }
    ]
  },
  {
    content: "The anomaly detection system has identified the following patterns in the uploaded data:\n\n**Detected Events:**\n\n- **11:14:25 UTC** - AoA sensor divergence initiated\n- **11:14:28 UTC** - Stall warning activation\n- **11:14:30 UTC** - Autopilot disconnect recorded\n- **11:14:43 UTC** - Parameters normalized\n\n**Correlation with Historic Cases:**\n\nThis pattern shows 87% similarity with the AF447 incident sensor failure sequence. The primary difference is the shorter duration and successful recovery.",
    citations: [
      { source: "A320 Flight Manual", section: "Section 4.3.2 - Stall Warning", page: "215" },
      { source: "BEA AF447 Report", reference: "Sensor Analysis Chapter", similarity: "87%" }
    ],
    anomalyHighlight: {
      type: "PATTERN_MATCH",
      confidence: 0.87,
      timeRange: "11:14:25 - 11:14:43 UTC"
    }
  }
];

const InvestigationChat = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [newInvestigationDialog, setNewInvestigationDialog] = useState(false);
  const [newInvestigationTitle, setNewInvestigationTitle] = useState("");
  const messagesEndRef = useRef(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const { user, logout } = useAuth();
  const { 
    investigations, 
    activeInvestigation, 
    createInvestigation, 
    selectInvestigation,
    addMessage,
    getInvestigationMessages,
    getUserInvestigations,
    getActiveInvestigationData
  } = useInvestigation();

  const userInvestigations = getUserInvestigations(user?.id);
  const currentInvestigation = getActiveInvestigationData();
  const messages = getInvestigationMessages(activeInvestigation);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-select first investigation if none selected
  useEffect(() => {
    if (!activeInvestigation && userInvestigations.length > 0) {
      selectInvestigation(userInvestigations[0].id);
    }
  }, [activeInvestigation, userInvestigations]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !activeInvestigation) return;

    // Add user message
    addMessage(activeInvestigation, {
      type: "user",
      content: message
    });

    setMessage("");
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      setIsTyping(false);
      const randomResponse = AI_RESPONSES[Math.floor(Math.random() * AI_RESPONSES.length)];
      addMessage(activeInvestigation, {
        type: "assistant",
        ...randomResponse
      });
    }, 1500 + Math.random() * 1500);
  };

  const handleNewInvestigation = () => {
    if (!newInvestigationTitle.trim()) return;
    
    const newInv = createInvestigation(
      newInvestigationTitle,
      `FL${Math.floor(1000 + Math.random() * 9000)}`,
      "A320",
      user?.id
    );
    
    setNewInvestigationDialog(false);
    setNewInvestigationTitle("");
    toast({
      title: "Investigation Created",
      description: `Started new investigation: ${newInvestigationTitle}`
    });
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleCopyCitation = (citation) => {
    const citationText = citation.section 
      ? `${citation.source} — ${citation.section} (p. ${citation.page})`
      : `${citation.source} — ${citation.reference}`;
    navigator.clipboard.writeText(citationText);
    toast({
      title: "Citation Copied",
      description: "Citation copied to clipboard"
    });
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside 
        className={`bg-navy text-navy-foreground flex flex-col transition-all duration-300 fixed left-0 top-0 bottom-0 z-40 ${
          sidebarCollapsed ? 'w-16' : 'w-72'
        }`}
      >
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border shrink-0">
          {!sidebarCollapsed && (
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Plane className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">AeroInvestigator</span>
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

        {/* New Investigation Button */}
        <div className="p-3 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                onClick={() => setNewInvestigationDialog(true)}
                className={`w-full justify-center gap-2 ${sidebarCollapsed ? 'px-2' : ''}`}
                variant="outline"
              >
                <Plus className="w-4 h-4" />
                {!sidebarCollapsed && <span>New Investigation</span>}
              </Button>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">New Investigation</TooltipContent>}
          </Tooltip>
        </div>

        {/* Conversations List */}
        <ScrollArea className="flex-1 px-3">
          {!sidebarCollapsed && (
            <p className="text-xs text-sidebar-foreground/50 px-2 py-2 uppercase tracking-wider">
              Recent Investigations
            </p>
          )}
          <div className="space-y-1 pb-4">
            {userInvestigations.map((inv) => (
              <Tooltip key={inv.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => selectInvestigation(inv.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 group ${
                      activeInvestigation === inv.id 
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground' 
                        : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{inv.title}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-sidebar-foreground/50">{inv.date}</p>
                          {inv.anomaliesCount > 0 && (
                            <Badge variant="outline" className="text-xs px-1 py-0 h-4 text-anomaly border-anomaly/30">
                              {inv.anomaliesCount}
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </button>
                </TooltipTrigger>
                {sidebarCollapsed && <TooltipContent side="right">{inv.title}</TooltipContent>}
              </Tooltip>
            ))}
          </div>
        </ScrollArea>

        {/* User Info & Sidebar Footer */}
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
                to="/upload"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
              >
                <Upload className="w-4 h-4" />
                {!sidebarCollapsed && <span className="text-sm">Upload Data</span>}
              </Link>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">Upload Data</TooltipContent>}
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/manuals"
                className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
              >
                <Book className="w-4 h-4" />
                {!sidebarCollapsed && <span className="text-sm">Manuals</span>}
              </Link>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">Manuals</TooltipContent>}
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

      {/* Main Chat Area */}
      <main className={`flex-1 flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'ml-16' : 'ml-72'}`}>
        {/* Header */}
        <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-background sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <h1 className="font-semibold text-lg">
              {currentInvestigation?.title || "Select an Investigation"}
            </h1>
            {currentInvestigation?.anomaliesCount > 0 && (
              <Badge variant="outline" className="text-xs text-anomaly border-anomaly/30">
                {currentInvestigation.anomaliesCount} Anomalies
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {currentInvestigation && (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/investigation/${activeInvestigation}`}>
                    <FileText className="w-4 h-4 mr-2" />
                    View Timeline
                  </Link>
                </Button>
                <Button size="sm">
                  Export Report
                </Button>
              </>
            )}
          </div>
        </header>

        {/* Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {messages.length === 0 && (
              <div className="text-center py-20">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No Messages Yet</h3>
                <p className="text-muted-foreground">
                  Start a new investigation or select an existing one to begin analysis.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-4 ${msg.type === 'user' ? 'justify-end' : ''} animate-fade-in`}>
                {msg.type !== 'user' && (
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    msg.type === 'system' ? 'bg-secondary' : 'bg-primary'
                  }`}>
                    {msg.type === 'system' ? (
                      <Plane className="w-5 h-5 text-primary" />
                    ) : (
                      <Bot className="w-5 h-5 text-primary-foreground" />
                    )}
                  </div>
                )}
                
                <div className={`max-w-2xl ${msg.type === 'user' ? 'order-first' : ''}`}>
                  <div className={`rounded-xl p-4 ${
                    msg.type === 'user' 
                      ? 'bg-primary text-primary-foreground' 
                      : msg.type === 'system'
                        ? 'bg-secondary'
                        : 'bg-card border border-border'
                  }`}>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {msg.content}
                    </div>
                  </div>

                  {/* Anomaly Highlight */}
                  {msg.anomalyHighlight && (
                    <div className="mt-3 p-3 rounded-lg anomaly-marker">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-anomaly" />
                        <span className="font-medium text-sm">Pattern Detected</span>
                        <Badge className="bg-anomaly/10 text-anomaly border-anomaly/20 text-xs">
                          {Math.round(msg.anomalyHighlight.confidence * 100)}% confidence
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Type: {msg.anomalyHighlight.type} | Time: {msg.anomalyHighlight.timeRange}
                      </p>
                    </div>
                  )}

                  {/* Citations */}
                  {msg.citations && (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs text-muted-foreground font-medium">Sources:</p>
                      {msg.citations.map((citation, index) => (
                        <div 
                          key={index}
                          className="flex items-center justify-between p-2 rounded-lg bg-secondary/50 border border-border text-xs"
                        >
                          <div>
                            <span className="font-medium">{citation.source}</span>
                            {citation.section && (
                              <span className="text-muted-foreground"> — {citation.section}</span>
                            )}
                            {citation.page && (
                              <span className="text-muted-foreground"> (p. {citation.page})</span>
                            )}
                            {citation.reference && (
                              <span className="text-muted-foreground"> — {citation.reference}</span>
                            )}
                            {citation.similarity && (
                              <Badge variant="outline" className="ml-2 text-xs">
                                {citation.similarity} match
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-6 w-6"
                              onClick={() => handleCopyCitation(citation)}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6">
                              <ExternalLink className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.type === 'user' && (
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-4 animate-fade-in">
                <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                  <Bot className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="bg-card border border-border rounded-xl p-4">
                  <div className="flex gap-1">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border p-4 bg-background">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={activeInvestigation ? "Ask about flight data, anomalies, or request analysis..." : "Select an investigation to start chatting"}
                className="flex-1"
                disabled={!activeInvestigation}
              />
              <Button type="submit" disabled={!message.trim() || isTyping || !activeInvestigation}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              All responses include citations to aircraft manuals and historic case references
            </p>
          </form>
        </div>
      </main>

      {/* New Investigation Dialog */}
      <Dialog open={newInvestigationDialog} onOpenChange={setNewInvestigationDialog}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>New Investigation</DialogTitle>
            <DialogDescription>
              Create a new investigation session. You can upload flight data after creating.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="Investigation title (e.g., Flight AA1234 Analysis)"
              value={newInvestigationTitle}
              onChange={(e) => setNewInvestigationTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleNewInvestigation()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewInvestigationDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleNewInvestigation} disabled={!newInvestigationTitle.trim()}>
              Create Investigation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InvestigationChat;
