import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/contexts/ThemeContext";
import {
  Plane,
  ArrowLeft,
  Moon,
  Sun,
  Database,
  Cpu,
  HardDrive,
  Wifi,
  WifiOff,
  FileText,
  Trash2,
  Info
} from "lucide-react";

const Settings = () => {
  const { theme, setTheme } = useTheme();
  
  const [offlineMode, setOfflineMode] = useState(() => JSON.parse(localStorage.getItem("aero_offline") || "true"));
  const [temperature, setTemperature] = useState(() => [parseFloat(localStorage.getItem("aero_temp") || "0.7")]);
  const [maxContext, setMaxContext] = useState(() => [parseInt(localStorage.getItem("aero_context") || "4096")]);
  const [reportTemplate, setReportTemplate] = useState(() => localStorage.getItem("aero_template") || "concise");

  useEffect(() => {
    localStorage.setItem("aero_offline", JSON.stringify(offlineMode));
  }, [offlineMode]);

  useEffect(() => {
    localStorage.setItem("aero_temp", temperature[0].toString());
  }, [temperature]);

  useEffect(() => {
    localStorage.setItem("aero_context", maxContext[0].toString());
  }, [maxContext]);

  useEffect(() => {
    localStorage.setItem("aero_template", reportTemplate);
  }, [reportTemplate]);

  const storageInfo = {
    used: 2.4,
    total: 10,
    investigations: 156,
    manuals: 5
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
          <h1 className="text-3xl font-bold mb-2">Settings</h1>
          <p className="text-muted-foreground">
            Configure application preferences and system settings
          </p>
        </div>

        <div className="space-y-6">
          {/* Connection Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {offlineMode ? <WifiOff className="w-5 h-5 text-primary" /> : <Wifi className="w-5 h-5 text-primary" />}
                Connection Mode
              </CardTitle>
              <CardDescription>Control how the application connects to services</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="offline-mode" className="text-base font-semibold">Offline Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    All data processed locally for maximum security
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={offlineMode ? "default" : "outline"} className="bg-success/10 text-success border-success/20">
                    {offlineMode ? "Enabled" : "Disabled"}
                  </Badge>
                  <Switch
                    id="offline-mode"
                    checked={offlineMode}
                    onCheckedChange={setOfflineMode}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <WifiOff className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-bold text-base mb-1">Offline Mode Active</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      All flight data analysis and LLM inference runs on your local machine. 
                      No data is transmitted to external servers, ensuring compliance with aviation data privacy requirements.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-primary" />
                Model Settings
              </CardTitle>
              <CardDescription>Configure the local LLM parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base font-semibold">Temperature</Label>
                    <p className="text-xs text-muted-foreground">
                      Lower values produce more focused, deterministic responses
                    </p>
                  </div>
                  <span className="text-sm font-mono bg-secondary font-bold px-3 py-1 rounded-md border border-border">
                    {temperature[0].toFixed(1)}
                  </span>
                </div>
                <Slider
                  value={temperature}
                  onValueChange={setTemperature}
                  min={0}
                  max={1}
                  step={0.1}
                  className="py-2"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base font-semibold">Max Context Length</Label>
                    <p className="text-xs text-muted-foreground">
                      Maximum context window for retrieved evidence and analysis
                    </p>
                  </div>
                  <span className="text-sm font-mono bg-secondary font-bold px-3 py-1 rounded-md border border-border">
                    {maxContext[0]} tokens
                  </span>
                </div>
                <Slider
                  value={maxContext}
                  onValueChange={setMaxContext}
                  min={1024}
                  max={8192}
                  step={1024}
                  className="py-2"
                />
              </div>
            </CardContent>
          </Card>

          {/* Vector Database */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5 text-primary" />
                Vector Database
              </CardTitle>
              <CardDescription>ChromaDB configuration for document retrieval</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Database Status</p>
                  <p className="font-bold text-base flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success animate-pulse" />
                    Connected
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Collections</p>
                  <p className="font-bold text-base">3 (manuals, cases, CVR)</p>
                </div>
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Vectors</p>
                  <p className="font-bold text-base">124,567</p>
                </div>
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Embedding Model</p>
                  <p className="font-bold text-base">all-MiniLM-L6-v2</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Storage */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-primary" />
                Local Storage
              </CardTitle>
              <CardDescription>Manage locally stored data and investigations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold">Storage Used</span>
                  <span className="text-sm font-bold">
                    {storageInfo.used} GB / {storageInfo.total} GB
                  </span>
                </div>
                <div className="h-4 rounded-full bg-secondary overflow-hidden border border-border/50 p-0.5">
                  <div 
                    className="h-full bg-primary rounded-full transition-all duration-1000 ease-out shadow-sm"
                    style={{ width: `${(storageInfo.used / storageInfo.total) * 100}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50 text-center">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Investigations</p>
                  <p className="text-3xl font-black text-primary">{storageInfo.investigations}</p>
                </div>
                <div className="p-4 rounded-xl bg-secondary/30 border border-border/50 text-center">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Loaded Manuals</p>
                  <p className="text-3xl font-black text-primary">{storageInfo.manuals}</p>
                </div>
              </div>

              <Button variant="outline" className="w-full text-danger border-danger/20 hover:bg-danger/5 hover:text-danger hover:border-danger/40 h-11">
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Old Investigations
              </Button>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {theme === "dark" ? <Moon className="w-5 h-5 text-primary" /> : <Sun className="w-5 h-5 text-primary" />}
                Appearance
              </CardTitle>
              <CardDescription>Customize the application's look and feel</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base font-semibold">Theme Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Switch between dark and light UI themes
                  </p>
                </div>
                <div className="flex bg-secondary p-1 rounded-lg border border-border">
                  <Button 
                    variant={theme === "light" ? "default" : "ghost"} 
                    size="sm" 
                    className="h-8 px-3"
                    onClick={() => setTheme("light")}
                  >
                    <Sun className="w-4 h-4 mr-2" />
                    Light
                  </Button>
                  <Button 
                    variant={theme === "dark" ? "default" : "ghost"} 
                    size="sm" 
                    className="h-8 px-3"
                    onClick={() => setTheme("dark")}
                  >
                    <Moon className="w-4 h-4 mr-2" />
                    Dark
                  </Button>
                  <Button 
                    variant={theme === "system" ? "default" : "ghost"} 
                    size="sm" 
                    className="h-8 px-3"
                    onClick={() => setTheme("system")}
                  >
                    System
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Export Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Export Settings
              </CardTitle>
              <CardDescription>Configure default report export options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label className="text-base font-semibold">Default Report Template</Label>
                <Select value={reportTemplate} onValueChange={setReportTemplate}>
                  <SelectTrigger className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="concise">Concise Summary</SelectItem>
                    <SelectItem value="full">Full Investigation Report</SelectItem>
                    <SelectItem value="technical">Technical Analysis</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between py-2 border-t border-border/50">
                <div>
                  <Label className="text-base font-semibold cursor-pointer" htmlFor="cvr-transcript">Include CVR Transcript</Label>
                  <p className="text-sm text-muted-foreground">
                    Append full transcript to exported reports
                  </p>
                </div>
                <Switch id="cvr-transcript" defaultChecked />
              </div>

              <div className="flex items-center justify-between py-2 border-t border-border/50">
                <div>
                  <Label className="text-base font-semibold cursor-pointer" htmlFor="raw-data">Include Raw Data</Label>
                  <p className="text-sm text-muted-foreground">
                    Attach CSV data files to the report
                  </p>
                </div>
                <Switch id="raw-data" />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Settings;
