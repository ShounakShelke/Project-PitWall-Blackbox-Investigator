import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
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
  Bot
} from "lucide-react";

const InvestigationChat = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Mock conversation data
  const [conversations, setConversations] = useState([
    { id: 1, title: "Flight AA1234 Analysis", date: "Dec 15, 2025", active: true },
    { id: 2, title: "Engine Failure Case Study", date: "Dec 14, 2025", active: false },
    { id: 3, title: "Stall Recovery Investigation", date: "Dec 12, 2025", active: false },
    { id: 4, title: "Sensor Malfunction Analysis", date: "Dec 10, 2025", active: false }
  ]);

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "system",
      content: "Welcome to AeroInvestigator. I'm ready to help you analyze flight data and investigate anomalies. You can ask questions about uploaded blackbox data, request explanations for detected anomalies, or search through aircraft manuals."
    },
    {
      id: 2,
      type: "user",
      content: "Explain the stall warning event at 11:14:25 UTC during the cruise phase."
    },
    {
      id: 3,
      type: "assistant",
      content: "Based on the FDR data analysis, the stall warning at 11:14:25 UTC occurred due to a combination of factors:\n\n**Root Cause Analysis:**\n\n1. **Angle of Attack (AoA) Sensor Discrepancy**: The left AoA sensor showed a 12° deviation from the right sensor, triggering an erroneous stall warning.\n\n2. **Flight Parameters at Event:**\n   - Indicated Airspeed: 245 knots (normal range)\n   - Altitude: FL350\n   - Pitch: +2.3°\n   - Load Factor: 1.02g\n\n3. **System Response**: The flight computer activated stick shaker based on the faulty AoA reading, despite actual aerodynamic conditions being within normal parameters.",
      citations: [
        { source: "A320 Flight Manual", section: "Section 4.3.2 - Stall Warning System", page: "215" },
        { source: "Historic Case DB", reference: "AF447 Sensor Analysis", similarity: "87%" }
      ],
      anomalyHighlight: {
        type: "SENSOR_FAILURE",
        confidence: 0.92,
        timeRange: "11:14:25 - 11:14:43 UTC"
      }
    }
  ]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    const newMessage = {
      id: messages.length + 1,
      type: "user",
      content: message
    };

    setMessages(prev => [...prev, newMessage]);
    setMessage("");
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      setIsTyping(false);
      const aiResponse = {
        id: messages.length + 2,
        type: "assistant",
        content: "I've analyzed the query. Based on the flight data recorder information and cross-referencing with the aircraft manual database, here's what I found:\n\n**Analysis Summary:**\n\nThe flight parameters indicate normal operation within the specified envelope. No anomalies detected in the queried timeframe.\n\nWould you like me to:\n1. Generate a detailed timeline of events\n2. Compare with similar historic patterns\n3. Export findings to a report",
        citations: [
          { source: "Boeing 737 FCOM", section: "Chapter 8 - Flight Controls", page: "8-42" }
        ]
      };
      setMessages(prev => [...prev, aiResponse]);
    }, 2000);
  };

  const handleNewInvestigation = () => {
    const newConv = {
      id: conversations.length + 1,
      title: "New Investigation",
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      active: true
    };
    setConversations(prev => [newConv, ...prev.map(c => ({ ...c, active: false }))]);
    setMessages([{
      id: 1,
      type: "system",
      content: "New investigation started. Upload flight data or ask a question to begin analysis."
    }]);
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={`bg-navy text-navy-foreground flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-72'}`}>
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
          {!sidebarCollapsed && (
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Plane className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">AeroInvestigator</span>
            </Link>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 rounded-lg hover:bg-sidebar-accent transition-colors"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* New Investigation Button */}
        <div className="p-3">
          <Button 
            onClick={handleNewInvestigation}
            className={`w-full justify-start gap-2 ${sidebarCollapsed ? 'px-2' : ''}`}
            variant="outline"
          >
            <Plus className="w-4 h-4" />
            {!sidebarCollapsed && <span>New Investigation</span>}
          </Button>
        </div>

        {/* Conversations List */}
        {!sidebarCollapsed && (
          <ScrollArea className="flex-1 px-3">
            <div className="space-y-1 pb-4">
              <p className="text-xs text-sidebar-foreground/50 px-2 py-2 uppercase tracking-wider">
                Recent Investigations
              </p>
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                    conv.active 
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground' 
                      : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{conv.title}</p>
                    <p className="text-xs text-sidebar-foreground/50">{conv.date}</p>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Sidebar Footer */}
        <div className="border-t border-sidebar-border p-3 space-y-1">
          <Link
            to="/upload"
            className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <Upload className="w-4 h-4" />
            {!sidebarCollapsed && <span className="text-sm">Upload Data</span>}
          </Link>
          <Link
            to="/manuals"
            className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <Book className="w-4 h-4" />
            {!sidebarCollapsed && <span className="text-sm">Manuals</span>}
          </Link>
          <Link
            to="/settings"
            className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <Settings className="w-4 h-4" />
            {!sidebarCollapsed && <span className="text-sm">Settings</span>}
          </Link>
          <Link
            to="/"
            className={`flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <LogOut className="w-4 h-4" />
            {!sidebarCollapsed && <span className="text-sm">Logout</span>}
          </Link>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-background">
          <div className="flex items-center gap-3">
            <h1 className="font-semibold text-lg">Flight AA1234 Analysis</h1>
            <Badge variant="outline" className="text-xs">3 Anomalies</Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/investigation/1">
                <FileText className="w-4 h-4 mr-2" />
                View Timeline
              </Link>
            </Button>
            <Button size="sm">
              Export Report
            </Button>
          </div>
        </header>

        {/* Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-4 ${msg.type === 'user' ? 'justify-end' : ''}`}>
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
                        <span className="font-medium text-sm">Anomaly Detected</span>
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
                            <Button variant="ghost" size="icon" className="h-6 w-6">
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
              <div className="flex gap-4">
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
                placeholder="Ask about flight data, anomalies, or request analysis..."
                className="flex-1"
              />
              <Button type="submit" disabled={!message.trim() || isTyping}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              All responses include citations to aircraft manuals and historic case references
            </p>
          </form>
        </div>
      </main>
    </div>
  );
};

export default InvestigationChat;
