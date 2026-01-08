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
  Upload as UploadIcon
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
    formData.append("aircraft_type", "General"); // Could add UI for this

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
    // Implement search logic if API supports it, or filter local
  };

  const filteredManuals = manuals.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-navy text-navy-foreground border-b border-sidebar-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link to="/chat">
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

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold mb-2">Aircraft Manual Knowledge Base</h1>
            <p className="text-muted-foreground">
                Search through aircraft manuals and technical documentation
            </p>
          </div>
          {isAdmin && (
            <div>
                <Input 
                  type="file" 
                  className="hidden" 
                  id="manual-upload" 
                  onChange={handleFileUpload}
                  accept=".pdf"
                  disabled={isUploading}
                />
                <Button asChild disabled={isUploading}>
                    <label htmlFor="manual-upload" className="cursor-pointer">
                      <UploadIcon className="w-4 h-4 mr-2" />
                      {isUploading ? "Uploading..." : "Upload New Manual"}
                    </label>
                </Button>
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-6">
             {/* Search Bar */}
             <form onSubmit={handleSearch}>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search uploaded manuals..."
                  className="pl-12 pr-24 h-12 text-lg"
                />
              </div>
            </form>

            {/* List */}
            <Card>
                <CardHeader>
                    <CardTitle>Available Manuals</CardTitle>
                </CardHeader>
                <CardContent>
                    {filteredManuals.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">No manuals found. Upload one to get started.</p>
                    ) : (
                        <div className="space-y-4">
                            {filteredManuals.map((manual) => (
                                <div 
                                    key={manual.id} 
                                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-secondary/20 cursor-pointer"
                                    onClick={() => setSelectedManual(manual)}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center text-primary">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="font-medium">{manual.name}</p>
                                            <p className="text-sm text-muted-foreground">{manual.date}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button 
                                            variant="ghost" 
                                            size="icon"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                window.open(`${API_URL}/data/${manual.name}`, '_blank');
                                            }}
                                        >
                                            <ExternalLink className="w-4 h-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon">
                                            <Download className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
          </div>

          {/* Details Sidebar */}
          <div>
            {selectedManual ? (
              <Card className="h-full flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span className="truncate" title={selectedManual.name}>{selectedManual.name}</span>
                    <Badge variant="outline">{selectedManual.type}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 flex-1 flex flex-col">
                  <div className="flex-1 bg-secondary/20 rounded-lg border border-dashed flex items-center justify-center min-h-[300px] relative overflow-hidden group">
                     {/* Mock Preview - In real app, this would be PDF.js or an iframe if supported */}
                     <div className="text-center p-6 space-y-2">
                        <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto" />
                        <p className="text-sm text-muted-foreground">Preview unavailable for this file type.</p>
                        <Button 
                            variant="link" 
                            className="text-primary"
                            onClick={() => window.open(`${API_URL}/data/${selectedManual.name}`, '_blank')}
                        >
                            Open in new tab to view
                        </Button>
                     </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Upload Date</p>
                      <p className="font-medium">{selectedManual.date}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Size</p>
                      <p className="font-medium">{selectedManual.size}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button 
                        className="flex-1"
                        onClick={() => window.open(`${API_URL}/data/${selectedManual.name}`, '_blank')}
                    >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Open PDF
                    </Button>
                    <Button variant="outline" className="flex-1">
                        <Download className="w-4 h-4 mr-2" />
                        Download
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
                <Card className="bg-secondary/10 border-dashed h-full flex items-center justify-center">
                    <CardContent className="py-12 text-center text-muted-foreground">
                        <Book className="w-12 h-12 mx-auto mb-4 opacity-50" />
                        <p>Select a manual from the list to view details</p>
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
