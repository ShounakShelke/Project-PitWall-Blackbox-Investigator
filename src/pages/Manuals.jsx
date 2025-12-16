import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  Filter
} from "lucide-react";

const Manuals = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedManual, setSelectedManual] = useState(null);

  const manuals = [
    { id: 1, name: "Airbus A320 FCOM", type: "A320", pages: 2456, size: "45.2 MB", date: "2024-06" },
    { id: 2, name: "Boeing 737 MAX FCOM", type: "B737 MAX", pages: 1892, size: "38.7 MB", date: "2024-08" },
    { id: 3, name: "A320 Quick Reference Handbook", type: "A320", pages: 324, size: "12.1 MB", date: "2024-06" },
    { id: 4, name: "B777 Flight Crew Operations Manual", type: "B777", pages: 3102, size: "52.8 MB", date: "2024-04" },
    { id: 5, name: "A350 Systems Description", type: "A350", pages: 1654, size: "41.3 MB", date: "2024-07" }
  ];

  const searchResults = [
    {
      manual: "Airbus A320 FCOM",
      section: "4.3.2 - Stall Warning System",
      page: 215,
      excerpt: "The stall warning system activates when computed AoA exceeds the threshold value. In case of sensor disagreement greater than 10°, the system uses the highest AoA value for safety margin.",
      score: 0.94
    },
    {
      manual: "Airbus A320 FCOM",
      section: "7.2.1 - AoA Sensor Monitoring",
      page: 342,
      excerpt: "AoA sensors are monitored continuously. Discrepancy exceeding 1.5° for more than 10 seconds triggers ECAM alert: AoA DISAGREE.",
      score: 0.89
    },
    {
      manual: "A320 Quick Reference Handbook",
      section: "Abnormal Procedures - AoA Disagreement",
      page: 45,
      excerpt: "In case of AoA DISAGREE: Verify ADR status, cross-check with backup instruments, maintain appropriate airspeed margins.",
      score: 0.85
    },
    {
      manual: "Boeing 737 MAX FCOM",
      section: "5.4 - Angle of Attack System",
      page: 512,
      excerpt: "The AoA vane provides angle of attack information to the flight control computers. System includes two independent sensors for redundancy.",
      score: 0.72
    }
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    // In real app, this would trigger API search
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

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Aircraft Manual Knowledge Base</h1>
          <p className="text-muted-foreground">
            Search through aircraft manuals and technical documentation
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Search & Results */}
          <div className="lg:col-span-2 space-y-6">
            {/* Search Bar */}
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search manuals... (e.g., 'stall warning system', 'AoA sensor limits')"
                  className="pl-12 pr-24 h-12 text-lg"
                />
                <Button type="submit" className="absolute right-2 top-1/2 transform -translate-y-1/2">
                  Search
                </Button>
              </div>
            </form>

            {/* Filter Chips */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Filter className="w-4 h-4" />
                Filter:
              </span>
              {["All", "A320", "B737", "B777", "A350"].map((filter) => (
                <Badge
                  key={filter}
                  variant={filter === "All" ? "default" : "outline"}
                  className="cursor-pointer hover:bg-primary/10"
                >
                  {filter}
                </Badge>
              ))}
            </div>

            {/* Search Results */}
            {searchQuery && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Search Results</h2>
                  <span className="text-sm text-muted-foreground">
                    {searchResults.length} results found
                  </span>
                </div>

                {searchResults.map((result, index) => (
                  <Card key={index} className="hover-lift cursor-pointer">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium">{result.manual}</p>
                          <p className="text-sm text-muted-foreground">
                            {result.section} • Page {result.page}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {Math.round(result.score * 100)}% relevance
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                        "...{result.excerpt}..."
                      </p>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="h-7 text-xs">
                          <Pin className="w-3 h-3 mr-1" />
                          Pin to Investigation
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-xs">
                          <Copy className="w-3 h-3 mr-1" />
                          Copy Citation
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 text-xs">
                          <ExternalLink className="w-3 h-3 mr-1" />
                          View Full Section
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Empty State */}
            {!searchQuery && (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Book className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">Search Aircraft Manuals</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Enter a search query to find relevant sections from aircraft flight manuals, 
                    quick reference handbooks, and technical documentation.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Manual Library */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Loaded Manuals
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px] pr-4">
                  <div className="space-y-3">
                    {manuals.map((manual) => (
                      <div
                        key={manual.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedManual?.id === manual.id
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => setSelectedManual(manual)}
                      >
                        <div className="flex items-start justify-between mb-1">
                          <p className="font-medium text-sm">{manual.name}</p>
                          <Badge variant="outline" className="text-xs">{manual.type}</Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{manual.pages.toLocaleString()} pages</span>
                          <span>•</span>
                          <span>{manual.size}</span>
                          <span>•</span>
                          <span>{manual.date}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Manual Details */}
            {selectedManual && (
              <Card className="mt-4">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{selectedManual.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground">Aircraft Type</p>
                      <p className="font-medium">{selectedManual.type}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Pages</p>
                      <p className="font-medium">{selectedManual.pages.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">File Size</p>
                      <p className="font-medium">{selectedManual.size}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Last Updated</p>
                      <p className="font-medium">{selectedManual.date}</p>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Download Manual
                  </Button>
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
