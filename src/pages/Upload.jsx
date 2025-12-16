import { useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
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
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Upload = () => {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [validationResults, setValidationResults] = useState(null);
  const navigate = useNavigate();
  const { toast } = useToast();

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
    if (droppedFile && droppedFile.name.endsWith('.csv')) {
      processFile(droppedFile);
    } else {
      toast({
        title: "Invalid File",
        description: "Please upload a CSV file.",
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

  const processFile = (selectedFile) => {
    setFile(selectedFile);
    setUploadProgress(0);
    
    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          // Simulate validation
          setValidationResults({
            status: "success",
            warnings: ["Timestamp gap detected between rows 234-235 (> 5 seconds)"],
            errors: [],
            columns: ["timestamp", "ias", "alt", "pitch", "roll", "n1", "aoa"],
            rowCount: 12450
          });
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    
    // Simulate analysis
    setTimeout(() => {
      setIsAnalyzing(false);
      setAnalysisComplete(true);
      toast({
        title: "Analysis Complete",
        description: "3 anomalies detected. Redirecting to investigation view."
      });
      
      setTimeout(() => {
        navigate("/investigation/new");
      }, 1500);
    }, 3000);
  };

  const resetUpload = () => {
    setFile(null);
    setUploadProgress(0);
    setValidationResults(null);
    setIsAnalyzing(false);
    setAnalysisComplete(false);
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
          <Card 
            className={`border-2 border-dashed transition-colors ${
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
                  Drag & Drop Flight Data (FDR CSV)
                </h3>
                <p className="text-muted-foreground mb-6">
                  or click to browse your local filesystem
                </p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />
                <Button asChild>
                  <label htmlFor="file-upload" className="cursor-pointer">
                    Select CSV File
                  </label>
                </Button>
              </div>
            </CardContent>
          </Card>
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
                      {validationResults.columns.map((col) => (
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
                  {validationResults.warnings.length > 0 && (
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
                3 anomalies detected. Redirecting to investigation view...
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Upload;
