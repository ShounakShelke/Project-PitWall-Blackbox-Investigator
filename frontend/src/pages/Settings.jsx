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
          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                Appearance
              </CardTitle>
              <CardDescription>Customize the look and feel of the application</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="dark-mode">Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Toggle between light and dark theme
                  </p>
                </div>
                <Switch
                  id="dark-mode"
                  checked={theme === 'dark'}
                  onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                />
              </div>
            </CardContent>
          </Card>

          {/* Connection Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {offlineMode ? <WifiOff className="w-5 h-5" /> : <Wifi className="w-5 h-5" />}
                Connection Mode
              </CardTitle>
              <CardDescription>Control how the application connects to services</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="offline-mode">Offline Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    All data processed locally for maximum security
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={offlineMode ? "default" : "outline"} className="text-xs">
                    {offlineMode ? "Enabled" : "Disabled"}
                  </Badge>
                  <Switch
                    id="offline-mode"
                    checked={offlineMode}
                    onCheckedChange={setOfflineMode}
                  />
                </div>
              </div>

              <div className="p-4 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Offline Mode Active</p>
                    <p className="text-sm text-muted-foreground">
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
                <Cpu className="w-5 h-5" />
                Model Settings
              </CardTitle>
              <CardDescription>Configure the local LLM parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Temperature</Label>
                  <span className="text-sm font-mono bg-secondary px-2 py-1 rounded">
                    {temperature[0].toFixed(1)}
                  </span>
                </div>
                <Slider
                  value={temperature}
                  onValueChange={setTemperature}
                  min={0}
                  max={1}
                  step={0.1}
                />
                <p className="text-xs text-muted-foreground">
                  Lower values produce more focused, deterministic responses
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Max Context Length</Label>
                  <span className="text-sm font-mono bg-secondary px-2 py-1 rounded">
                    {maxContext[0]} tokens
                  </span>
                </div>
                <Slider
                  value={maxContext}
                  onValueChange={setMaxContext}
                  min={1024}
                  max={8192}
                  step={1024}
                />
                <p className="text-xs text-muted-foreground">
                  Maximum context window for retrieved evidence and analysis
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Vector Database */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Vector Database
              </CardTitle>
              <CardDescription>ChromaDB configuration for document retrieval</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Database Status</p>
                  <p className="font-medium flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-success" />
                    Connected
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Collections</p>
                  <p className="font-medium">3 (manuals, cases, CVR)</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Total Vectors</p>
                  <p className="font-medium">124,567</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Embedding Model</p>
                  <p className="font-medium">all-MiniLM-L6-v2</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Storage */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="w-5 h-5" />
                Local Storage
              </CardTitle>
              <CardDescription>Manage locally stored data and investigations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Storage Used</span>
                  <span className="text-sm font-medium">
                    {storageInfo.used} GB / {storageInfo.total} GB
                  </span>
                </div>
                <div className="h-3 rounded-full bg-secondary overflow-hidden">
                  <div 
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${(storageInfo.used / storageInfo.total) * 100}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Investigations</p>
                  <p className="text-2xl font-bold">{storageInfo.investigations}</p>
                </div>
                <div className="p-4 rounded-lg bg-secondary/50">
                  <p className="text-sm text-muted-foreground">Loaded Manuals</p>
                  <p className="text-2xl font-bold">{storageInfo.manuals}</p>
                </div>
              </div>

              <Button variant="outline" className="w-full text-danger border-danger/30 hover:bg-danger/10">
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Old Investigations
              </Button>
            </CardContent>
          </Card>

          {/* Export Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Export Settings
              </CardTitle>
              <CardDescription>Configure default report export options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Default Report Template</Label>
                <Select value={reportTemplate} onValueChange={setReportTemplate}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="concise">Concise Summary</SelectItem>
                    <SelectItem value="full">Full Investigation Report</SelectItem>
                    <SelectItem value="technical">Technical Analysis</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Include CVR Transcript</Label>
                  <p className="text-sm text-muted-foreground">
                    Append full transcript to exported reports
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label>Include Raw Data</Label>
                  <p className="text-sm text-muted-foreground">
                    Attach CSV data files to the report
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Settings;
