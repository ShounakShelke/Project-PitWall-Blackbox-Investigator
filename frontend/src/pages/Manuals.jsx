import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  Plane,
  ArrowLeft,
  Search,
  Book,
  FileText,
  Download,
  Pin,
  Copy,
  ExternalLink,
  Filter,
  Upload as UploadIcon,
  Trash2,
  Edit
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const Manuals = () => {
  const { isAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedManual, setSelectedManual] = useState(null);
  const [manuals, setManuals] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const API_URL = "http://localhost:8000";

  useEffect(() => {
    fetchManuals();
  }, []);

  const fetchManuals = async () => {
    try {
        const res = await fetch(`${API_URL}/manuals`);
        if (res.ok) {
            const data = await res.json();
            setManuals(data.map(m => ({
                id: m.id,
                name: m.filename,
                type: "Manual",
                date: new Date(m.created_at).toLocaleDateString(),
                size: "Unknown"
            })));
        }
    } catch (e) {
        console.error("Failed to fetch manuals", e);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("aircraft_type", "General"); // Could add UI for

    try {
        const res = await fetch(`${API_URL}/manuals/upload`, {
            method: "POST",
            body: formData
        });

        if (res.ok) {
            toast({
                title: "Success",
                description: "Manual uploaded successfully"
            });
            fetchManuals();
        } else {
            throw new Error("Upload failed");
        }
    } catch (error) {
        toast({
            title: "Error",
            description: "Failed to upload manual",
            variant: "destructive"
        });
    } finally {
        setIsUploading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this manual?")) return;

    try {
        const res = await fetch(`${API_URL}/manuals/${id}`, {
            method: "DELETE"
        });

        if (res.ok) {
            toast({
                title: "Deleted",
                description: "Manual removed successfully"
            });
            fetchManuals();
        } else {
            throw new Error("Delete failed");
        }
    } catch (error) {
        toast({
            title: "Error",
            description: "Failed to delete manual",
            variant: "destructive"
        });
    }
  };

  const filteredManuals = manuals.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-navy text-navy-foreground border-b border-sidebar-border shrink-0">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link to={isAdmin ? "/admin" : "/chat"}>
                  <ArrowLeft className="w-5 h-5" />
                </Link>
              </Button>
              <Link to="/" className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                  <Plane className="w-6 h-6 text-primary-foreground" />
                </div>
                <span className="font-bold text-lg">AeroInvestigator</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 flex-1 overflow-hidden flex flex-col">
        <div className="mb-8 flex justify-between items-end shrink-0">
          <div>
            <h1 className="text-3xl font-bold mb-2">
                {isAdmin ? "Upload & Manage Manuals" : "Aircraft Manual Knowledge Base"}
            </h1>
            <p className="text-muted-foreground">
                {isAdmin 
                    ? "Upload, edit, and manage aircraft manuals for the RAG system" 
                    : "Search through aircraft manuals and technical documentation"}
            </p>
          </div>
          {isAdmin && (
            <div className="flex gap-2">
                <Input 
                  type="file" 
                  className="hidden" 
                  id="manual-upload" 
                  onChange={handleFileUpload}
                  accept=".pdf"
                  disabled={isUploading}
                />
                <Button asChild disabled={isUploading} className="cursor-pointer">
                    <label htmlFor="manual-upload">
                      <UploadIcon className="w-4 h-4 mr-2" />
                      {isUploading ? "Uploading..." : "Upload New Manual"}
                    </label>
                </Button>
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8 flex-1 overflow-hidden">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-6 flex flex-col overflow-hidden">
             {/* Search Bar */}
             <form onSubmit={handleSearch} className="shrink-0">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search manuals (e.g. B737 FCOM, A320 QRH)..."
                  className="pl-12 pr-24 h-12 text-lg lg:text-xl lg:h-14 bg-secondary/20 border-none shadow-sm focus:ring-primary/50"
                />
              </div>
            </form>

            {/* List */}
            <Card className="flex-1 flex flex-col overflow-hidden">
                <CardHeader>
                    <CardTitle className="text-xl flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" />
                        Available Manuals
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                    <ScrollArea className="h-full px-6 pb-6">
                        {filteredManuals.length === 0 ? (
                            <div className="text-center py-12 border-2 border-dashed rounded-xl bg-secondary/10">
                                <Book className="w-12 h-12 mx-auto mb-4 opacity-20" />
                                <p className="text-muted-foreground mb-1">No manuals found.</p>
                                <p className="text-xs text-muted-foreground">Try adjusting your search query.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {filteredManuals.map((manual) => (
                                    <div 
                                        key={manual.id} 
                                        className={`flex items-center justify-between p-4 border rounded-xl transition-all cursor-pointer group ${
                                            selectedManual?.id === manual.id 
                                                ? 'border-primary bg-primary/5 shadow-md ring-1 ring-primary/20' 
                                                : 'hover:border-primary/30 hover:bg-secondary/20'
                                        }`}
                                        onClick={() => setSelectedManual(manual)}
                                    >
                                        <div className="flex items-center gap-4 min-w-0">
                                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center transition-colors ${
                                                selectedManual?.id === manual.id ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground'
                                            }`}>
                                                <FileText className="w-6 h-6" />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-semibold truncate">{manual.name}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider">{manual.type}</Badge>
                                                    <span className="text-xs text-muted-foreground">{manual.date}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {isAdmin && (
                                                <>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon"
                                                        className="text-muted-foreground hover:text-primary"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toast({ title: "Edit Metadata", description: "Edit feature coming soon" });
                                                        }}
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon"
                                                        className="text-muted-foreground hover:text-danger"
                                                        onClick={(e) => handleDelete(manual.id, e)}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </>
                                            )}
                                            <Button 
                                                variant="ghost" 
                                                size="icon"
                                                className="text-muted-foreground hover:text-primary"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    window.open(`${API_URL}/data/${manual.name}`, '_blank');
                                                }}
                                            >
                                                <ExternalLink className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>
          </div>

          {/* Details Sidebar */}
          <div className="flex flex-col overflow-hidden">
            {selectedManual ? (
              <Card className="h-full flex flex-col overflow-hidden animate-in slide-in-from-right-4 duration-300 shadow-xl border-primary/20 bg-card/50 backdrop-blur-sm">
                <CardHeader className="pb-2 border-b">
                  <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                          <FileText className="w-4 h-4" />
                      </div>
                      <Badge variant="outline" className="text-[10px] uppercase">{selectedManual.type}</Badge>
                  </div>
                  <CardTitle className="text-lg leading-tight truncate" title={selectedManual.name}>
                    {selectedManual.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 flex-1 flex flex-col p-6 overflow-hidden">
                  <div className="flex-1 bg-secondary/10 rounded-xl border-2 border-dashed border-primary/10 flex flex-col items-center justify-center min-h-[250px] relative overflow-hidden group">
                     <div className="text-center p-6 space-y-4">
                        <div className="relative">
                            <FileText className="w-20 h-20 text-primary/10 mx-auto" />
                            <FileSearch className="w-10 h-10 text-primary absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div>
                            <p className="text-sm font-medium">Document Preview</p>
                            <p className="text-xs text-muted-foreground max-w-[150px] mx-auto mt-1">PDF Viewer initialized. Click 'Open' to view content.</p>
                        </div>
                        <Button 
                            variant="secondary" 
                            size="sm"
                            className="w-full flex items-center gap-2"
                            onClick={() => window.open(`${API_URL}/data/${selectedManual.name}`, '_blank')}
                        >
                            <ExternalLink className="w-3 h-3" />
                            View Full PDF
                        </Button>
                     </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Upload Date</p>
                      <p className="font-semibold text-sm">{selectedManual.date}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Size</p>
                      <p className="font-semibold text-sm">{selectedManual.size}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 py-2">
                    <Button 
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 py-6"
                        onClick={() => window.open(`${API_URL}/data/${selectedManual.name}`, '_blank')}
                    >
                        <ExternalLink className="w-5 h-5 mr-3" />
                        Open in New Tab
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" className="flex-1">
                            <Download className="w-4 h-4 mr-2" />
                            Download
                        </Button>
                        <Button variant="outline" className="flex-1">
                            <Pin className="w-4 h-4 mr-2" />
                            Pin
                        </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
                <Card className="bg-secondary/5 border-dashed border-2 h-full flex items-center justify-center">
                    <CardContent className="py-20 text-center">
                        <div className="w-20 h-20 rounded-full bg-secondary/20 flex items-center justify-center mx-auto mb-6 text-muted-foreground/30">
                            <Book className="w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">No Document Selected</h3>
                        <p className="text-muted-foreground max-w-[200px] mx-auto text-sm">
                            Select a manual from the system repository to view its technical details and contents.
                        </p>
                    </CardContent>
                </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Manuals;
