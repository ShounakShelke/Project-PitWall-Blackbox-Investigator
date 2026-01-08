import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plane,
  ArrowLeft,
  AlertTriangle,
  FileText,
  Download,
  Clock,
  TrendingUp,
  Activity,
  Copy,
  ExternalLink,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  RefreshCw,
  Upload as UploadIcon,
  FileSearch
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea
} from "recharts";

const Investigation = () => {
  const { id } = useParams();
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [analysisData, setAnalysisData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [flightData, setFlightData] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  const handleOcrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsOcrLoading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`http://localhost:8000/uploads/image`, {
        method: "POST",
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setOcrResult(data);
      } else {
        console.error("OCR upload failed");
      }
    } catch (error) {
      console.error("OCR error", error);
    } finally {
      setIsOcrLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
    fetchFlightData();
  }, [id]);

  const fetchAnalysis = async () => {
    try {
        const res = await fetch(`http://localhost:8000/investigations/${id}/analysis`);
        if (res.ok) {
            const data = await res.json();
            setAnalysisData(data);
        }
    } catch (e) {
        console.error("Failed to fetch analysis", e);
    } finally {
        setIsLoading(false);
    }
  };

  const fetchFlightData = async () => {
    try {
        const res = await fetch(`http://localhost:8000/investigations/${id}/flight-data`);
        if (res.ok) {
            const data = await res.json();
            if (data.flight_data && data.flight_data.length > 0) {
                setFlightData(data.flight_data);
            } else {
                // Fallback to generated demo data if no real data
                setFlightData(Array.from({ length: 60 }, (_, i) => ({
                    time: i,
                    timestamp: `11:14:${String(i).padStart(2, '0')}`,
                    ias: 270 - Math.random() * 20 - (i > 25 && i < 45 ? (i - 25) * 2 : 0),
                    alt: 35000 - (i > 30 ? (i - 30) * 10 : 0),
                    pitch: 2 + Math.random() * 2 + (i > 25 && i < 45 ? (i - 25) * 0.3 : 0),
                    aoa: 3 + Math.random() * 2 + (i > 25 && i < 45 ? (i - 25) * 0.5 : 0)
                })));
            }
        }
    } catch (e) {
        console.error("Failed to fetch flight data", e);
        // Use demo data on error
        setFlightData(Array.from({ length: 60 }, (_, i) => ({
            time: i,
            timestamp: `11:14:${String(i).padStart(2, '0')}`,
            ias: 270 - Math.random() * 20,
            alt: 35000,
            pitch: 2 + Math.random() * 2,
            aoa: 3 + Math.random() * 2
        })));
    }
  };

  const generateReport = async (type) => {
    setIsGeneratingReport(true);
    try {
        const res = await fetch(`http://localhost:8000/investigations/${id}/report`);
        if (res.ok) {
            const data = await res.json();
            setReportData(data);
            
            // Create downloadable report
            const reportText = formatReportForDownload(data, type);
            const blob = new Blob([reportText], { type: 'text/plain' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `investigation_report_${id}_${type}.txt`;
            a.click();
            window.URL.revokeObjectURL(url);
        }
    } catch (e) {
        console.error("Failed to generate report", e);
    } finally {
        setIsGeneratingReport(false);
    }
  };

  const formatReportForDownload = (data, type) => {
    const divider = "=".repeat(60);
    let report = `
${divider}
AIRCRAFT INCIDENT INVESTIGATION REPORT
${divider}
Report ID: ${data.report_id}
Generated: ${new Date(data.generated_at).toLocaleString()}
Investigation: ${data.title}
Flight ID: ${data.flight_id}
Aircraft Type: ${data.aircraft_type}
${divider}

EXECUTIVE SUMMARY
-----------------
Total Anomalies Detected: ${data.executive_summary?.total_anomalies || 0}
Investigation Status: ${data.executive_summary?.investigation_status || 'Pending'}
Primary Finding: ${data.executive_summary?.primary_finding || 'Under analysis'}

`;

    if (type === 'full') {
      report += `
OBSERVATION
-----------
${data.observation?.description || 'N/A'}

Key Findings:
${(data.observation?.key_findings || []).map((f, i) => `${i + 1}. ${f}`).join('\n')}

EVIDENCE
--------
Sources Consulted:
${(data.evidence?.sources_consulted || []).map(s => `• ${s}`).join('\n')}

Parameters Analyzed: ${(data.evidence?.fdr_parameters_analyzed || []).join(', ')}

Anomaly Timeline:
${(data.evidence?.anomaly_timeline || []).map(a => 
  `• [${a.timestamp}] ${a.type} - IAS: ${a.parameters?.ias}kt, Alt: ${a.parameters?.altitude}ft`
).join('\n') || 'No anomalies recorded'}

REASONING
---------
Methodology: ${data.reasoning?.methodology || 'N/A'}

Threshold Analysis:
${(data.reasoning?.threshold_analysis || []).map(t => 
  `• ${t.parameter} at ${t.timestamp}`
).join('\n') || 'No threshold violations'}

CONCLUSION
----------
Findings:
${(data.conclusion?.findings || []).map((f, i) => `${i + 1}. ${f}`).join('\n')}

Recommendations:
${(data.conclusion?.recommendations || []).map(r => `• ${r}`).join('\n')}

Confidence Level: ${data.conclusion?.confidence_level || 'PENDING'}
`;
    }

    report += `
${divider}
END OF REPORT
${divider}
`;
    return report;
  };


  const anomalies = analysisData?.anomalies || [];
  const timelineEvents = analysisData?.timeline || [];

  const evidenceSnippets = [
    {
      source: "A320 Flight Manual",
      section: "4.3.2 - Stall Warning System",
      page: "215",
      excerpt: "The stall warning system activates when computed AoA exceeds the threshold value. In case of sensor disagreement greater than 10°, the system uses the highest AoA value for safety margin."
    },
    {
      source: "A320 Flight Manual",
      section: "7.2.1 - AoA Sensor Monitoring",
      page: "342",
      excerpt: "AoA sensors are monitored continuously. Discrepancy exceeding 1.5° for more than 10 seconds triggers ECAM alert: AoA DISAGREE."
    },
    {
      source: "Historic Case Database",
      reference: "AF447 - June 2009",
      similarity: "87%",
      excerpt: "Similar AoA sensor disagreement pattern observed during high-altitude cruise. Ice crystal accumulation on pitot tubes led to cascading sensor failures."
    }
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium mb-2">Time: 11:14:{String(label).padStart(2, '0')}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(1)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-navy text-navy-foreground border-b border-sidebar-border sticky top-0 z-50">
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
                <span className="font-bold text-lg">Investigation AA1234</span>
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="bg-anomaly/20 text-anomaly border-anomaly/30">
                {anomalies.length} Anomalies
              </Badge>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => generateReport('full')}
                disabled={isGeneratingReport}
              >
                <Download className="w-4 h-4 mr-2" />
                {isGeneratingReport ? 'Generating...' : 'Export Report'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Chart Area */}
          <div className="lg:col-span-2 space-y-6">
            {/* Time Series Chart */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-primary" />
                    Flight Parameters
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      <span className="w-2 h-2 rounded-full bg-chart-speed mr-1" />
                      IAS
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      <span className="w-2 h-2 rounded-full bg-chart-pitch mr-1" />
                      Pitch
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      <span className="w-2 h-2 rounded-full bg-anomaly mr-1" />
                      AoA
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={flightData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="timestamp" 
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis 
                        yAxisId="left" 
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fontSize: 10 }}
                      />
                      <YAxis 
                        yAxisId="right" 
                        orientation="right" 
                        stroke="hsl(var(--muted-foreground))"
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      
                      {/* Dynamic Anomaly highlight regions */}
                      {anomalies.map((anomaly) => (
                        <ReferenceArea 
                          key={anomaly.id}
                          yAxisId="left"
                          x1={anomaly.startTime} 
                          x2={anomaly.endTime} 
                          fill="hsl(var(--anomaly))" 
                          fillOpacity={0.1}
                          stroke="hsl(var(--anomaly))"
                          strokeDasharray="3 3"
                        />
                      ))}
                      
                      <Line 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="ias" 
                        stroke="hsl(var(--chart-speed))" 
                        strokeWidth={2}
                        dot={false}
                        name="IAS (kt)"
                      />
                      <Line 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="pitch" 
                        stroke="hsl(var(--chart-pitch))" 
                        strokeWidth={2}
                        dot={false}
                        name="Pitch (°)"
                      />
                      <Line 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="aoa" 
                        stroke="hsl(var(--anomaly))" 
                        strokeWidth={2}
                        dot={false}
                        name="AoA (°)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Anomalies List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-anomaly" />
                  Detected Anomalies
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {anomalies.length === 0 ? (
                    <div className="text-center py-8 border-2 border-dashed rounded-lg bg-secondary/10">
                      <p className="text-muted-foreground italic">No anomalies detected in this flight.</p>
                    </div>
                  ) : (
                    anomalies.map((anomaly) => (
                      <div
                        key={anomaly.id}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                          selectedAnomaly?.id === anomaly.id
                            ? 'border-anomaly bg-anomaly/5'
                            : 'border-border hover:border-anomaly/50'
                        }`}
                        onClick={() => setSelectedAnomaly(anomaly)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge className="bg-anomaly/10 text-anomaly border-anomaly/20">
                              {anomaly.type.replace('_', ' ')}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {anomaly.confidence}% confidence
                            </Badge>
                          </div>
                          <ChevronRight className={`w-4 h-4 transition-transform ${
                            selectedAnomaly?.id === anomaly.id ? 'rotate-90' : ''
                          }`} />
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{anomaly.description}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {anomaly.startTime} - {anomaly.endTime}
                          </span>
                          <span>Channels: {anomaly.channels.join(', ')}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* CVR Player (Mock) */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-primary" />
                  CVR Audio & Transcript
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Audio Player */}
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/50">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setIsPlaying(!isPlaying)}
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                      <div 
                        className={`h-full bg-primary transition-all duration-300 ${isPlaying ? 'w-full' : 'w-1/3'}`} 
                        style={{ transitionTimingFunction: 'linear', transitionDuration: isPlaying ? '35s' : '0.5s' }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground">11:14:25 / 11:15:00</span>
                  </div>

                  {/* Transcript */}
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                    <div className="flex gap-3 text-sm">
                      <Badge variant="outline" className="shrink-0 h-5">PF</Badge>
                      <p><span className="text-muted-foreground text-[10px] font-mono">11:14:25</span> - "Stall warning, what's happening?"</p>
                    </div>
                    <div className="flex gap-3 text-sm">
                      <Badge variant="outline" className="shrink-0 h-5">PM</Badge>
                      <p><span className="text-muted-foreground text-[10px] font-mono">11:14:27</span> - "AoA disagree message on ECAM"</p>
                    </div>
                    <div className="flex gap-3 text-sm">
                      <Badge variant="outline" className="shrink-0 h-5">PF</Badge>
                      <p><span className="text-muted-foreground text-[10px] font-mono">11:14:30</span> - "Taking manual control, autopilot disconnected"</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar - Evidence Panel */}
          <div className="space-y-6">
            <Tabs defaultValue="evidence">
              <TabsList className="w-full">
                <TabsTrigger value="evidence" className="flex-1">Evidence</TabsTrigger>
                <TabsTrigger value="timeline" className="flex-1">Timeline</TabsTrigger>
                <TabsTrigger value="ocr" className="flex-1 text-anomaly">OCR</TabsTrigger>
              </TabsList>

              <TabsContent value="ocr" className="mt-4 space-y-4">
                <Card className="border-anomaly/30 bg-anomaly/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <FileSearch className="w-4 h-4 text-anomaly" />
                      Visual Evidence OCR
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-col items-center justify-center border-2 border-dashed border-anomaly/20 rounded-lg p-6 hover:bg-anomaly/5 transition-colors cursor-pointer relative">
                      <input 
                        type="file" 
                        className="absolute inset-0 opacity-0 cursor-pointer" 
                        onChange={handleOcrUpload}
                        accept="image/*"
                      />
                      <UploadIcon className="w-8 h-8 text-anomaly/50 mb-2" />
                      <p className="text-sm font-medium">Upload Evidence Image</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Supports PNG, JPG (Max 5MB)</p>
                    </div>

                    {isOcrLoading && (
                      <div className="flex items-center justify-center py-4">
                        <RefreshCw className="w-5 h-5 text-anomaly animate-spin mr-2" />
                        <span className="text-sm font-medium animate-pulse">Extracting text...</span>
                      </div>
                    )}

                    {ocrResult && (
                      <div className="space-y-3 animate-fade-in">
                        <div className="p-3 rounded-lg bg-card border border-anomaly/20">
                          <p className="text-[10px] font-bold text-anomaly uppercase mb-1">Extracted Text</p>
                          <div className="max-h-40 overflow-y-auto text-xs font-mono leading-relaxed whitespace-pre-wrap">
                            {ocrResult.extracted_text}
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-muted-foreground">MD5: {ocrResult.md5.substring(0, 16)}...</span>
                          <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2 text-anomaly" onClick={() => {
                             navigator.clipboard.writeText(ocrResult.extracted_text);
                          }}>
                            <Copy className="w-3 h-3 mr-1" />
                            Copy Text
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="evidence" className="mt-4 space-y-4">
                {evidenceSnippets.map((snippet, index) => (
                  <Card key={index} className="overflow-hidden group hover:border-primary/30 transition-colors">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-bold text-sm text-primary">{snippet.source}</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                            {snippet.section && `${snippet.section} • p.${snippet.page}`}
                            {snippet.reference && snippet.reference}
                          </p>
                        </div>
                        {snippet.similarity && (
                          <Badge variant="secondary" className="text-[10px] h-5">
                            {snippet.similarity} match
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground italic leading-relaxed border-l-2 border-primary/20 pl-3">
                        "{snippet.excerpt}"
                      </p>
                      <div className="flex items-center gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" className="h-7 text-[10px] px-2" onClick={() => {
                            navigator.clipboard.writeText(snippet.excerpt);
                            // Simple toast simulation or implementation if available
                        }}>
                          <Copy className="w-3 h-3 mr-1" />
                          Copy
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-[10px] px-2">
                          <ExternalLink className="w-3 h-3 mr-1" />
                          Source
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="timeline" className="mt-4">
                <Card className="border-border/50 shadow-inner bg-secondary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      Sequential Event Log
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-2">
                    <ScrollArea className="h-[400px] pr-4">
                      {timelineEvents.length === 0 ? (
                        <p className="text-center text-muted-foreground text-sm italic py-10">No timeline data available.</p>
                      ) : (
                        <div className="relative ml-2 border-l-2 border-primary/20 pl-6 space-y-6 py-2">
                          {timelineEvents.map((event, index) => (
                            <div key={index} className="relative">
                              <div className={`absolute -left-[31px] w-4 h-4 rounded-full border-2 border-background ${
                                event.type === 'anomaly' ? 'bg-anomaly' :
                                event.type === 'warning' ? 'bg-warning' :
                                event.type === 'success' ? 'bg-success' :
                                'bg-primary'
                              } shadow-sm z-10`} />
                              
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono font-bold bg-secondary px-1.5 py-0.5 rounded text-muted-foreground border border-border/50">
                                    {event.time}
                                  </span>
                                  <Badge variant="outline" className={`text-[10px] uppercase px-1 h-4 ${
                                    event.type === 'anomaly' ? 'text-anomaly border-anomaly/20 bg-anomaly/5' :
                                    'text-muted-foreground border-border bg-secondary/20'
                                  }`}>
                                    {event.type}
                                  </Badge>
                                </div>
                                <p className="text-sm font-medium leading-tight">{event.event}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Root Cause Summary */}
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Root Cause Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-foreground/80 leading-relaxed mb-4">
                  {analysisData?.root_cause || "Analyzing flight parameters to determine root cause..."}
                </p>
                <div className="flex items-center justify-between text-xs pt-3 border-t">
                  <span className="text-muted-foreground">System Confidence</span>
                  <Badge className="bg-success/10 text-success border-success/20">
                    {anomalies[0]?.confidence ? `High (${anomalies[0].confidence}%)` : "Pending Analysis"}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Export Options */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Export Options
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start text-sm h-9"
                  onClick={() => generateReport('summary')}
                  disabled={isGeneratingReport}
                >
                  <Download className="w-3.5 h-3.5 mr-2" />
                  {isGeneratingReport ? 'Generating...' : 'Concise Summary (TXT)'}
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start text-sm h-9"
                  onClick={() => generateReport('full')}
                  disabled={isGeneratingReport}
                >
                  <Download className="w-3.5 h-3.5 mr-2" />
                  {isGeneratingReport ? 'Generating...' : 'Full Investigation Report (TXT)'}
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start text-sm h-9"
                  onClick={() => {
                    const csvContent = flightData.map(d => 
                      `${d.timestamp},${d.ias},${d.alt},${d.pitch},${d.aoa},${d.flight_case || 'Normal'}`
                    ).join('\n');
                    const blob = new Blob([`timestamp,ias_kts,altitude_ft,pitch_deg,aoa_deg,flight_case\n${csvContent}`], { type: 'text/csv' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `flight_data_${id}.csv`;
                    a.click();
                    window.URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="w-3.5 h-3.5 mr-2" />
                  Raw Telemetry (CSV)
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Investigation;
