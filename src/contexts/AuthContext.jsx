import { createContext, useContext, useState, useEffect } from "react";

// Mock user database
const MOCK_USERS = [
  {
    id: "auth-001",
    email: "admin@aeroinvestigator.gov",
    password: "admin123",
    role: "admin",
    name: "System Administrator",
    organization: "AeroInvestigator HQ"
  },
  {
    id: "auth-002",
    email: "investigator@ntsb.gov",
    password: "ntsb123",
    role: "authority",
    name: "Dr. John Smith",
    organization: "NTSB (USA)",
    status: "approved"
  },
  {
    id: "auth-003",
    email: "sarah@faa.gov",
    password: "faa123",
    role: "authority",
    name: "Sarah Connor",
    organization: "FAA (USA)",
    status: "approved"
  }
];

// Mock pending registrations
const INITIAL_PENDING = [
  { id: "p1", name: "Dr. Sarah Mitchell", email: "sarah.mitchell@aviation.gov", organization: "NTSB", date: "2025-12-14", status: "pending" },
  { id: "p2", name: "Capt. James Rodriguez", email: "j.rodriguez@faa.gov", organization: "FAA", date: "2025-12-15", status: "pending" },
  { id: "p3", name: "Dr. Emily Chen", email: "e.chen@dgca.in", organization: "DGCA India", date: "2025-12-15", status: "pending" },
  { id: "p4", name: "Mark Thompson", email: "m.thompson@easa.eu", organization: "EASA", date: "2025-12-16", status: "pending" },
  { id: "p5", name: "Anna Kowalski", email: "a.kowalski@ulc.gov.pl", organization: "ULC Poland", date: "2025-12-16", status: "pending" }
];

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingApprovals, setPendingApprovals] = useState(INITIAL_PENDING);
  const [registeredUsers, setRegisteredUsers] = useState(MOCK_USERS.filter(u => u.role === "authority"));

  // Check for stored session on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("aero_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email, password) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const foundUser = MOCK_USERS.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (foundUser) {
      const userData = { ...foundUser };
      delete userData.password;
      setUser(userData);
      localStorage.setItem("aero_user", JSON.stringify(userData));
      return { success: true, user: userData };
    }

    return { success: false, error: "Invalid email or password" };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("aero_user");
  };

  const register = async (formData) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Check if email already exists
    const emailExists = MOCK_USERS.some(u => u.email.toLowerCase() === formData.email.toLowerCase()) ||
      pendingApprovals.some(p => p.email.toLowerCase() === formData.email.toLowerCase());

    if (emailExists) {
      return { success: false, error: "Email already registered" };
    }

    // Add to pending approvals
    const newPending = {
      id: `p${Date.now()}`,
      name: formData.fullName,
      email: formData.email,
      organization: formData.organization,
      designation: formData.designation,
      date: new Date().toISOString().split('T')[0],
      status: "pending"
    };

    setPendingApprovals(prev => [newPending, ...prev]);
    return { success: true };
  };

  const approveUser = (userId) => {
    const pending = pendingApprovals.find(p => p.id === userId);
    if (pending) {
      setPendingApprovals(prev => prev.filter(p => p.id !== userId));
      setRegisteredUsers(prev => [...prev, {
        id: `auth-${Date.now()}`,
        email: pending.email,
        name: pending.name,
        organization: pending.organization,
        role: "authority",
        status: "active",
        investigations: 0
      }]);
    }
  };

  const rejectUser = (userId) => {
    setPendingApprovals(prev => prev.filter(p => p.id !== userId));
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    isAuthority: user?.role === "authority",
    login,
    logout,
    register,
    pendingApprovals,
    registeredUsers,
    approveUser,
    rejectUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
