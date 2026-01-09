import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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



const InvestigationChat = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [message, setMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [newInvestigationDialog, setNewInvestigationDialog] = useState(false);
  const [newInvestigationTitle, setNewInvestigationTitle] = useState("");
  const [newInvestigationFile, setNewInvestigationFile] = useState(null);
  const [fdrUploadDialog, setFdrUploadDialog] = useState(false);
  const [isUploadingFDR, setIsUploadingFDR] = useState(false);
  const [renameDialog, setRenameDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [selectedInvestigation, setSelectedInvestigation] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams();

  const { user, logout } = useAuth();
  const {
    investigations,
    activeInvestigation,
    createInvestigation,
    selectInvestigation,
    addMessage,
    getInvestigationMessages,
    getUserInvestigations,
    renameInvestigation,
    deleteInvestigation,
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

  // Handle URL routing for investigations
  useEffect(() => {
    if (id) {
      if (id !== activeInvestigation) {
        selectInvestigation(id);
      }
    } else {
      // Fallback: Auto-select first investigation if none selected and no ID in URL
      if (!activeInvestigation && userInvestigations.length > 0) {
        // Determine the most recent one or default
        const mostRecent = userInvestigations[0].id;
        navigate(`/chat/${mostRecent}`, { replace: true });
      }
    }
  }, [id, activeInvestigation, userInvestigations]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim() || !activeInvestigation) return;

    const currentMessage = message;
    setMessage("");
    setIsTyping(true);

    // addMessage in context handles the API call to backend and subsequent assistant response
    try {
        await addMessage(activeInvestigation, {
          type: "user",
          content: currentMessage
        });
    } catch (error) {
        toast({
            title: "Error",
            description: "Failed to send message",
            variant: "destructive"
        });
    } finally {
        setIsTyping(false);
    }
  };

  const handleFDRUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!activeInvestigation) {
      toast({
        title: "No Investigation Selected",
        description: "Please select or create an investigation first",
        variant: "destructive"
      });
      return;
    }

    setIsUploadingFDR(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch(`http://localhost:8000/uploads?investigation_id=${activeInvestigation}`, {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        const data = await response.json();
        toast({
          title: "FDR Data Uploaded",
          description: `${file.name} uploaded successfully. Analysis in progress...`
        });
        
        await addMessage(activeInvestigation, {
          type: "user",
          content: `I have uploaded FDR data file: ${file.name}. Please analyze this flight data and identify any anomalies.`
        });
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Failed to upload FDR data. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploadingFDR(false);
      setFdrUploadDialog(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleNewInvestigation = async () => {
    if (!newInvestigationTitle.trim()) return;
    
    // Optimistic UI update: Close dialog immediately to prevent user waiting
    const tempTitle = newInvestigationTitle;
    setNewInvestigationDialog(false);
    setNewInvestigationTitle("");
    
    try {
        // Create Investigation
        const newInv = await createInvestigation(
          tempTitle,
          `FL${Math.floor(1000 + Math.random() * 9000)}`,
          "A320",
          user?.id
        );
        
        if (newInv) {
            // Navigate immediately
            navigate(`/chat/${newInv.id}`);
            
            // Handle file upload in background
            if (newInvestigationFile) {
                try {
                    toast({
                      title: "Uploading Flight Data...",
                      description: "Attaching FDR file to investigation.",
                    });

                    const formData = new FormData();
                    formData.append('file', newInvestigationFile);
                    
                    const response = await fetch(`http://localhost:8000/uploads?investigation_id=${newInv.id}`, {
                        method: 'POST',
                        body: formData
                    });
                    
                    if (response.ok) {
                        // Trigger analysis explicit check to ensure DB consistency
                        try {
                            await fetch(`http://localhost:8000/investigations/${newInv.id}/analysis`);
                        } catch (e) { console.log("Analysis trigger warmup", e); }

                        // Send system message about upload
                        await addMessage(newInv.id, {
                           type: "user",
                           content: `I have started a new investigation with FDR data file: ${newInvestigationFile.name}. Please analyze.`
                        });
                        
                        toast({
                          title: "Data Uploaded",
                          description: "Analysis started successfully."
                        });
                    }
                } catch (e) {
                    console.error("Upload failed", e);
                    toast({
                        title: "Upload Warning",
                        description: "Investigation created, but file upload encounters errors.",
                        variant: "destructive"
                    });
                }
            } else {
                 // Just a starter message if no file
                 await addMessage(newInv.id, {
                    type: "system",
                    content: `Investigation '${tempTitle}' initialized. You can now upload FDR data or ask questions.`
                 });
            }
            
            setNewInvestigationFile(null);
        }
    } catch (e) {
        toast({
            title: "Creation Failed",
            description: "Could not create investigation.",
            variant: "destructive"
        });
        // Re-open if failed
        setNewInvestigationDialog(true);
    }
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

  const handleRenameInvestigation = async () => {
    if (!newTitle.trim() || !selectedInvestigation) return;

    try {
      await renameInvestigation(selectedInvestigation.id, { title: newTitle });
      setRenameDialog(false);
      setSelectedInvestigation(null);
      setNewTitle("");
      toast({
        title: "Investigation Renamed",
        description: "The investigation has been successfully renamed."
      });
    } catch (error) {
      toast({
        title: "Rename Failed",
        description: "Failed to rename the investigation.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteInvestigation = async () => {
    if (!selectedInvestigation) return;

    try {
      await deleteInvestigation(selectedInvestigation.id);
      setDeleteDialog(false);
      setSelectedInvestigation(null);

      // If the deleted investigation was active, navigate away
      if (activeInvestigation === selectedInvestigation.id) {
        const remainingInvestigations = userInvestigations.filter(inv => inv.id !== selectedInvestigation.id);
        if (remainingInvestigations.length > 0) {
          navigate(`/chat/${remainingInvestigations[0].id}`);
        } else {
          navigate("/chat");
        }
      }

      toast({
        title: "Investigation Deleted",
        description: "The investigation has been successfully deleted."
      });
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "Failed to delete the investigation.",
        variant: "destructive"
      });
    }
  };


  return (
    <div className="h-screen w-full bg-background flex overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={`bg-navy text-navy-foreground flex flex-col transition-all duration-300 relative z-40 ${
          sidebarCollapsed ? 'w-16' : 'w-100'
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
          className="absolute -right-3 top-20 mt-1 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors z-50"
        >
          {sidebarCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>

        {/* New Investigation Button */}
        <div className="p-3 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => setNewInvestigationDialog(true)}
                className={`w-full justify-center gap-2 p-3 ${sidebarCollapsed ? 'px-2' : ''}`}
                variant="outline"
              >
                <Plus className="w-4 h-t" />
                {!sidebarCollapsed && <span>New Investigation</span>}
              </Button>
            </TooltipTrigger>
            {sidebarCollapsed && <TooltipContent side="right">New Investigation</TooltipContent>}
          </Tooltip>
        </div>

        {/* Navigation Links */}
        <div className="px-3 space-y-1 shrink-0">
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
                  <div className={`w-full rounded-lg transition-colors flex items-center gap-2 group ${
                    activeInvestigation === inv.id
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'hover:bg-sidebar-accent/50 text-sidebar-foreground/80'
                  }`}>
                    <button
                      onClick={() => navigate(`/chat/${inv.id}`)}
                      className="flex-1 text-left px-3 py-2 flex items-center gap-2"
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
                    {!sidebarCollapsed && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreVertical className="w-3 h-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedInvestigation(inv);
                              setNewTitle(inv.title);
                              setRenameDialog(true);
                            }}
                          >
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setSelectedInvestigation(inv);
                              setDeleteDialog(true);
                            }}
                            className="text-destructive"
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </TooltipTrigger>
                {sidebarCollapsed && <TooltipContent side="right">{inv.title}</TooltipContent>}
              </Tooltip>
            ))}
          </div>
        </ScrollArea>

        {/* User Info */}
        <div className="border-t border-sidebar-border p-3 shrink-0">
          {!sidebarCollapsed && user && (
            <div className="px-3 py-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-sidebar-foreground/50 truncate">{user.email}</p>
            </div>
          )}
        </div>

       <Tooltip>
          <TooltipTrigger asChild>
            <Link
              to="/settings"
              className={`flex items-center gap-2 ms-2 px-3 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors text-sidebar-foreground/80 ${sidebarCollapsed ? 'justify-center' : ''}`}
            >
              <Settings className="w-4 h-4" />
              {!sidebarCollapsed && <span className="text-sm">Settings</span>}
            </Link>
          </TooltipTrigger>
          {sidebarCollapsed && <TooltipContent side="right">Settings</TooltipContent>}
        </Tooltip>
        
        {/* Logout */}
        <div className="p-3 shrink-0">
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
      <main className="flex-1 flex flex-col min-w-0 transition-all duration-300">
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
                {/* Hidden file input for FDR upload */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFDRUpload}
                  accept=".json,.jsonl,.csv"
                  className="hidden"
                />
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingFDR}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isUploadingFDR ? 'Uploading...' : 'Upload FDR'}
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/investigation/${activeInvestigation}`}>
                    <FileText className="w-4 h-4 mr-2" />
                    View Timeline
                  </Link>
                </Button>
                <Button 
                  size="sm"
                  onClick={() => navigate(`/investigation/${activeInvestigation}`)}
                >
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
                      {typeof msg.content === 'object' ? (
                        <div className="space-y-3">
                          {msg.content.Observation && (
                            <div>
                              <h4 className="font-semibold text-sm mb-1">Observation:</h4>
                              <p className="text-sm">{msg.content.Observation}</p>
                            </div>
                          )}
                          {msg.content.Evidence && (
                            <div>
                              <h4 className="font-semibold text-sm mb-1">Evidence:</h4>
                              <p className="text-sm">{msg.content.Evidence}</p>
                            </div>
                          )}
                          {msg.content.Reasoning && (
                            <div>
                              <h4 className="font-semibold text-sm mb-1">Reasoning:</h4>
                              <p className="text-sm">{msg.content.Reasoning}</p>
                            </div>
                          )}
                          {msg.content.Conclusion && (
                            <div>
                              <h4 className="font-semibold text-sm mb-1">Conclusion:</h4>
                              <p className="text-sm">{msg.content.Conclusion}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        msg.content
                      )}
                    </div>
                  </div>

                  {/* Anomaly Highlight */}
                  {msg.anomalyHighlight && (
                    <div className="mt-3 p-3 rounded-lg bg-primary text-primary-foreground">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-primary-foreground" />
                        <span className="font-medium text-sm">Pattern Detected</span>
                        <Badge className="bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30 text-xs">
                          {Math.round(msg.anomalyHighlight.confidence * 100)}% confidence
                        </Badge>
                      </div>
                      <p className="text-xs text-primary-foreground/80">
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
                <div className="bg-card border border-border rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex gap-1">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                  <span className="text-[10px] text-muted-foreground font-medium animate-pulse">
                    {/* Dynamic Status for UX during long Ollama inference */}
                    Blackbox Intelligence is thinking...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border p-4 bg-background">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
            <div className="flex gap-3 mt-2">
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
            <div className="mt-4">
                <p className="text-sm font-medium mb-2">Upload FDR Data (Optional)</p>
                <Input
                    type="file"
                    accept=".json,.jsonl,.csv"
                    onChange={(e) => setNewInvestigationFile(e.target.files?.[0])}
                />
            </div>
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

      {/* Rename Investigation Dialog */}
      <Dialog open={renameDialog} onOpenChange={setRenameDialog}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Rename Investigation</DialogTitle>
            <DialogDescription>
              Enter a new title for this investigation.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="New investigation title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRenameInvestigation()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleRenameInvestigation} disabled={!newTitle.trim()}>
              Rename
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Investigation Dialog */}
      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle>Delete Investigation</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedInvestigation?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteInvestigation}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InvestigationChat;
