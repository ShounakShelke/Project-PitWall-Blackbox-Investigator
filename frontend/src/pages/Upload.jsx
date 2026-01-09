import { useState, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plane,
  Upload as UploadIcon,
  FileText,
  AlertCircle,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Table,
  X,
  RefreshCw,
  Clock,
  Search,
  FileSearch,
  Trash2,
  Trash
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

import { useInvestigation } from "@/contexts/InvestigationContext";
import { useAuth } from "@/contexts/AuthContext";

const Upload = () => {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [validationResults, setValidationResults] = useState(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { createInvestigation, refreshInvestigations } = useInvestigation();
  const { user } = useAuth();

  const [recentUploads, setRecentUploads] = useState([]);
  const [viewingFile, setViewingFile] = useState(null);
  const [fileContent, setFileContent] = useState(null);

  const API_URL = "http://localhost:8000";

  useEffect(() => {
    fetchRecentUploads();
  }, []);

  const fetchRecentUploads = async () => {
    try {
        const res = await fetch(`${API_URL}/uploads`);
        if (res.ok) {
            const data = await res.json();
            setRecentUploads(data);
        }
    } catch (e) {
        console.error("Failed to fetch recent uploads", e);
    }
  };

  const handleViewContent = async (fileId) => {
    try {
        const res = await fetch(`${API_URL}/uploads/${fileId}/content`);
        if (res.ok) {
            const data = await res.json();
            setFileContent(data);
            setViewingFile(recentUploads.find(u => u.id === fileId));
        }
    } catch (e) {
        toast({ title: "Error", description: "Could not fetch file content", variant: "destructive" });
    }
  };

  // Mock sample data preview
  const sampleData = [
    { timestamp: "2025-02-11T11:14:00Z", ias: 270, alt: 35000, pitch: 2.1, roll: 0.5, n1: 89.2, aoa: 3.2 },
    { timestamp: "2025-02-11T11:14:05Z", ias: 268, alt: 35000, pitch: 2.3, roll: 0.4, n1: 89.1, aoa: 3.4 },
    { timestamp: "2025-02-11T11:14:10Z", ias: 265, alt: 35000, pitch: 2.8, roll: 0.3, n1: 88.9, aoa: 4.1 },
    { timestamp: "2025-02-11T11:14:15Z", ias: 260, alt: 35000, pitch: 3.2, roll: 0.2, n1: 88.5, aoa: 5.8 },
    { timestamp: "2025-02-11T11:14:20Z", ias: 252, alt: 34980, pitch: 4.1, roll: -0.5, n1: 88.0, aoa: 8.2 }
  ];

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.csv') || droppedFile.name.endsWith('.json') || droppedFile.name.endsWith('.jsonl'))) {
      processFile(droppedFile);
    } else {
      toast({
        title: "Invalid File",
        description: "Please upload a CSV, JSON, or JSONL file.",
        variant: "destructive"
      });
    }
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const processFile = async (selectedFile) => {
    setFile(selectedFile);
    setUploadProgress(10);
    
    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
        const res = await fetch(`${API_URL}/uploads`, {
            method: "POST",
            body: formData
        });

        if (res.ok) {
            const data = await res.json();
            setUploadProgress(100);
            if (data.validation) {
                setValidationResults(data.validation);
            }
            if (data.status === "processing") {
                toast({
                    title: "Ingestion Started",
                    description: "Flight data is being analyzed in the background. You can start the investigation now.",
                });
            }
            fetchRecentUploads();
        } else {
             setUploadProgress(0);
             toast({ title: "Upload Failed", variant: "destructive" });
        }
    } catch (e) {
        setUploadProgress(0);
        console.error(e);
        toast({ title: "Upload Error", description: "Could not connect to backend.", variant: "destructive" });
    }
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    
    try {
        const flightId = file.name.split('.')[0] || "FL-UNKNOWN";
        const inv = await createInvestigation(
            `Analysis of ${file.name}`,
            flightId, 
            "Unknown Type",
            user?.id || "auth-001"
        );
        
        setIsAnalyzing(false);
        setAnalysisComplete(true);
        
        if (inv) {
            toast({
                title: "Analysis Started",
                description: "Redirecting to investigation view."
            });
            setTimeout(() => {
                navigate(`/investigation/${inv.id}`);
            }, 1000);
        }
    } catch (e) {
        setIsAnalyzing(false);
        toast({ title: "Analysis Failed", variant: "destructive" });
    }
  };

  const resetUpload = () => {
    setFile(null);
    setUploadProgress(0);
    setValidationResults(null);
    setIsAnalyzing(false);
    setAnalysisComplete(false);
  };

  const handleClearAllHistory = async () => {
    if (!confirm("Are you sure you want to clear all upload history? This action cannot be undone.")) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/uploads`, {
        method: "DELETE"
      });

      if (res.ok) {
        toast({
          title: "History Cleared",
          description: "All upload history has been cleared successfully."
        });
        fetchRecentUploads();
      } else {
        toast({
          title: "Error",
          description: "Failed to clear upload history.",
          variant: "destructive"
        });
      }
    } catch (e) {
      console.error("Failed to clear history", e);
      toast({
        title: "Error",
        description: "Could not connect to backend.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteUpload = async (fileId, filename) => {
    if (!confirm(`Are you sure you want to delete "${filename}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`${API_URL}/uploads/${fileId}`, {
        method: "DELETE"
      });

      if (res.ok) {
        toast({
          title: "Upload Deleted",
          description: `"${filename}" has been deleted successfully.`
        });
        fetchRecentUploads();
        refreshInvestigations(user?.id);
      } else {
        toast({
          title: "Error",
          description: "Failed to delete upload.",
          variant: "destructive"
        });
      }
    } catch (e) {
      console.error("Failed to delete upload", e);
      toast({
        title: "Error",
        description: "Could not connect to backend.",
        variant: "destructive"
      });
    }
  };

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

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Upload Flight Data</h1>
          <p className="text-muted-foreground">
            Upload FDR/CVR data in CSV format for analysis
          </p>
        </div>

        {/* Upload Area */}
        {!file && (
          <div className="space-y-8">
            <Card 
                className={`border-2 border-dashed transition-all hover:border-primary/50 ${
                isDragging ? 'border-primary bg-primary/5' : 'border-border'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                <CardContent className="py-16">
                <div className="text-center">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <UploadIcon className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">
                    Ingest Flight Data (JSON, JSONL, CSV)
                    </h3>
                    <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    Drag flight logs here or browse to import into the investigator vault.
                    </p>
                    <input
                    type="file"
                    accept=".csv,.json,.jsonl"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                    />
                    <Button asChild size="lg" className="px-8">
                        <label htmlFor="file-upload" className="cursor-pointer">
                            Browse Files
                        </label>
                    </Button>
                </div>
                </CardContent>
            </Card>

            {/* Recent Uploads */}
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <Clock className="w-5 h-5 text-primary" />
                        Recently Ingested Data
                    </h2>
                    {recentUploads.length > 0 && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleClearAllHistory}
                            className="text-destructive hover:text-destructive"
                        >
                            <Trash className="w-4 h-4 mr-2" />
                            Clear All History
                        </Button>
                    )}
                </div>
                <div className="grid gap-4">
                    {recentUploads.length === 0 ? (
                        <p className="text-muted-foreground italic">No data ingested yet.</p>
                    ) : (
                        recentUploads.map((u) => (
                            <Card key={u.id} className="hover:bg-secondary/10 transition-colors">
                                <CardContent className="p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded bg-primary/5 flex items-center justify-center text-primary">
                                            {u.file_type === 'csv' ? <FileText className="w-5 h-5" /> : <Plane className="w-5 h-5" />}
                                        </div>
                                        <div>
                                            <p className="font-medium text-sm">{u.filename}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {new Date(u.created_at).toLocaleString()} • {u.file_type.toUpperCase()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleViewContent(u.id)}>
                                            <Search className="w-4 h-4 mr-2" />
                                            Explore
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleDeleteUpload(u.id, u.filename)}
                                            className="text-destructive hover:text-destructive"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>
          </div>
        )}

        {/* File Processing */}
        {file && !analysisComplete && (
          <div className="space-y-6">
            {/* File Info Card */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{file.name}</CardTitle>
                      <CardDescription>
                        {(file.size / 1024).toFixed(1)} KB
                      </CardDescription>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={resetUpload}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {uploadProgress < 100 ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Uploading...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-success">
                    <CheckCircle className="w-4 h-4" />
                    <span>Upload complete</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Validation Results */}
            {validationResults && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Table className="w-5 h-5" />
                    Data Validation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Status */}
                  <div className="flex items-center gap-2">
                    {validationResults.status === "success" ? (
                      <>
                        <CheckCircle className="w-5 h-5 text-success" />
                        <span className="font-medium text-success">Validation Passed</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-5 h-5 text-danger" />
                        <span className="font-medium text-danger">Validation Failed</span>
                      </>
                    )}
                  </div>

                  {/* Columns */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Detected Columns:</p>
                    <div className="flex flex-wrap gap-2">
                      {validationResults?.columns?.map((col) => (
                        <Badge key={col} variant="secondary">{col}</Badge>
                      ))}
                    </div>
                  </div>

                  {/* Row Count */}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Total Rows:</span>
                    <span className="font-medium">{validationResults.rowCount.toLocaleString()}</span>
                  </div>

                  {/* Warnings */}
                  {validationResults?.warnings?.length > 0 && (
                    <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="w-4 h-4 text-warning" />
                        <span className="font-medium text-sm">Warnings</span>
                      </div>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {validationResults.warnings.map((warning, i) => (
                          <li key={i}>• {warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Sample Data Preview */}
            {validationResults && (
              <Card>
                <CardHeader>
                  <CardTitle>Data Preview (First 5 Rows)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-2 px-3 font-medium text-muted-foreground">Timestamp</th>
                          <th className="text-right py-2 px-3 font-medium text-muted-foreground">IAS (kt)</th>
                          <th className="text-right py-2 px-3 font-medium text-muted-foreground">Alt (ft)</th>
                          <th className="text-right py-2 px-3 font-medium text-muted-foreground">Pitch (°)</th>
                          <th className="text-right py-2 px-3 font-medium text-muted-foreground">Roll (°)</th>
                          <th className="text-right py-2 px-3 font-medium text-muted-foreground">N1 (%)</th>
                          <th className="text-right py-2 px-3 font-medium text-muted-foreground">AoA (°)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sampleData.map((row, i) => (
                          <tr key={i} className="border-b border-border/50">
                            <td className="py-2 px-3 font-mono text-xs">{row.timestamp}</td>
                            <td className="text-right py-2 px-3">{row.ias}</td>
                            <td className="text-right py-2 px-3">{row.alt.toLocaleString()}</td>
                            <td className="text-right py-2 px-3">{row.pitch}</td>
                            <td className="text-right py-2 px-3">{row.roll}</td>
                            <td className="text-right py-2 px-3">{row.n1}</td>
                            <td className={`text-right py-2 px-3 ${row.aoa > 6 ? 'text-anomaly font-medium' : ''}`}>
                              {row.aoa}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Analyze Button */}
            {validationResults && (
              <div className="flex justify-end">
                <Button 
                  size="lg" 
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="min-w-[200px]"
                >
                  {isAnalyzing ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      Analyze Flight <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Analysis Progress */}
            {isAnalyzing && (
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="py-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                      <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium mb-1">Running Analysis...</p>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p>• Detecting anomalies in flight parameters</p>
                        <p>• Retrieving relevant manual sections</p>
                        <p>• Matching against historic patterns</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Analysis Complete */}
        {analysisComplete && (
          <Card className="border-success/30 bg-success/5">
            <CardContent className="py-8 text-center">
              <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-success" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Analysis Complete!</h3>
              <p className="text-muted-foreground mb-4">
                Patterns identified. Redirecting to investigation view...
              </p>
            </CardContent>
          </Card>
        )}

        {/* Data Content Modal */}
        {viewingFile && fileContent && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
                <Card className="w-full max-w-4xl max-h-[80vh] flex flex-col shadow-2xl">
                    <CardHeader className="flex flex-row items-center justify-between border-b shrink-0">
                        <div>
                            <CardTitle>{viewingFile.filename}</CardTitle>
                            <CardDescription>
                                Raw data explorer (First {Array.isArray(fileContent) ? fileContent.length : 1} records)
                            </CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => { setViewingFile(null); setFileContent(null); }}>
                            <X className="w-4 h-4" />
                        </Button>
                    </CardHeader>
                    <CardContent className="overflow-hidden p-0">
                        <ScrollArea className="h-[50vh]">
                            <div className="p-6">
                                <pre className="bg-secondary/50 p-4 rounded-lg text-xs font-mono overflow-x-auto">
                                    {JSON.stringify(fileContent, null, 2)}
                                </pre>
                            </div>
                        </ScrollArea>
                    </CardContent>
                    <CardFooter className="border-t py-4 shrink-0">
                        <Button className="w-full" onClick={() => { setViewingFile(null); setFileContent(null); }}>
                            Close Explorer
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        )}
      </main>
    </div>
  );
};

export default Upload;
