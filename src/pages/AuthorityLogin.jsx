import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plane, Mail, Lock, ArrowRight, Eye, EyeOff, Shield, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const AuthorityLogin = () => {
  const [loginType, setLoginType] = useState("authority");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const result = await login(email, password);

    setIsLoading(false);
    
    if (result.success) {
      toast({
        title: "Login Successful",
        description: `Welcome back, ${result.user.name}!`,
      });
      
      // Redirect based on role
      if (result.user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/chat");
      }
    } else {
      toast({
        title: "Login Failed",
        description: result.error,
        variant: "destructive"
      });
    }
  };

  const fillDemoCredentials = (type) => {
    if (type === "admin") {
      setEmail("admin@aeroinvestigator.gov");
      setPassword("admin123");
      setLoginType("admin");
    } else {
      setEmail("investigator@ntsb.gov");
      setPassword("ntsb123");
      setLoginType("authority");
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy relative overflow-hidden">
        <div className="absolute inset-0 aviation-grid opacity-20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-primary-light/20 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex flex-col justify-center items-center w-full p-12 text-navy-foreground">
          <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center mb-8 animate-float">
            <Plane className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-bold mb-4 text-center">AeroInvestigator</h1>
          <p className="text-lg text-navy-foreground/70 text-center max-w-md">
            AI-Powered Aircraft Crash Investigation Portal for Aviation Authorities
          </p>
          
          <div className="mt-16 space-y-4 w-full max-w-sm">
            <div className="flex items-center gap-3 text-navy-foreground/60">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-primary text-sm">✓</span>
              </div>
              <span>Instant blackbox analysis</span>
            </div>
            <div className="flex items-center gap-3 text-navy-foreground/60">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-primary text-sm">✓</span>
              </div>
              <span>RAG-powered evidence retrieval</span>
            </div>
            <div className="flex items-center gap-3 text-navy-foreground/60">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-primary text-sm">✓</span>
              </div>
              <span>Citation-backed reports</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Plane className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl">AeroInvestigator</span>
          </Link>

          <Card className="border-0 shadow-xl">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl">Sign In</CardTitle>
              <CardDescription>
                Enter your credentials to access the investigation portal
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Demo Credentials */}
              <div className="mb-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-sm font-medium mb-3">Demo Credentials (Click to fill)</p>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => fillDemoCredentials("authority")}
                    className={loginType === "authority" ? "border-primary bg-primary/10" : ""}
                  >
                    <User className="w-3 h-3 mr-1" />
                    Authority
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => fillDemoCredentials("admin")}
                    className={loginType === "admin" ? "border-primary bg-primary/10" : ""}
                  >
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </Button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="investigator@aviation.gov"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Signing in...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Sign In <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </Button>
              </form>

              <div className="mt-6 text-center text-sm">
                <span className="text-muted-foreground">Don't have an account? </span>
                <Link to="/register" className="text-primary hover:underline font-medium">
                  Register here
                </Link>
              </div>

              <div className="mt-4 p-4 rounded-lg bg-secondary/50 border border-border">
                <p className="text-xs text-muted-foreground text-center">
                  <strong>Demo Mode:</strong> Use the buttons above to quickly fill in demo credentials for testing.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AuthorityLogin;
