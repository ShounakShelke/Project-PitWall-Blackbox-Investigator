import { createContext, useContext, useState, useEffect } from "react";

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
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);

  const API_URL = "http://localhost:8000";

  // Check for stored session on mount
  // Check for stored session on mount
  // Check for stored session on mount
  useEffect(() => {
    // Intentionally disabled persistence for stricter security/testing
    // const storedUser = localStorage.getItem("aero_user");
    // if (storedUser) {
    //   try {
    //     const parsedUser = JSON.parse(storedUser);
    //     setUser(parsedUser);
    //     if (parsedUser.role === 'admin') {
    //        fetchAdminData();
    //     }
    //   } catch (e) {
    //     console.error("Failed to parse stored user", e);
    //     localStorage.removeItem("aero_user");
    //   }
    // }
    setIsLoading(false);
  }, []);

  const fetchAdminData = async () => {
    try {
      const pendingRes = await fetch(`${API_URL}/admin/users?status=pending`);
      const pendingData = await pendingRes.json();
      setPendingApprovals(pendingData.map(u => ({
          id: u.user_id,
          name: u.name,
          email: u.email,
          organization: u.organization,
          date: new Date(u.created_at).toLocaleDateString(),
          status: u.status
      })));

      const acceptedRes = await fetch(`${API_URL}/admin/users?status=active`);
      const acceptedData = await acceptedRes.json();
      setRegisteredUsers(acceptedData.filter(u => u.role === 'authority').map(u => ({
          id: u.user_id,
          name: u.name,
          email: u.email,
          organization: u.organization,
          status: u.status,
          role: u.role
      })));
    } catch (error) {
      console.error("Failed to fetch admin data:", error);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setUser(data.user);
        localStorage.setItem("aero_user", JSON.stringify(data.user));
        
        // Fetch admin data if admin
        if (data.user.role === 'admin') {
            fetchAdminData();
        }
        
        return { success: true, user: data.user };
      } else {
        return { success: false, error: data.detail || "Invalid email or password" };
      }
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: "Connection error. Is backend running?" };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("aero_user");
    setPendingApprovals([]);
    setRegisteredUsers([]);
  };

  const register = async (formData) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password, 
          name: formData.fullName,
          organization: formData.organization,
          role: "authority"
        }),
      });

      const data = await response.json();

      if (response.ok) {
        return { success: true };
      } else {
        return { success: false, error: data.detail || "Registration failed" };
      }
    } catch (error) {
      console.error("Registration error:", error);
      return { success: false, error: "Connection error" };
    }
  };

  const approveUser = async (userId) => {
    try {
        const response = await fetch(`${API_URL}/admin/users/${userId}/approve`, {
            method: "POST",
        });
        if (response.ok) {
            // Refresh lists
            fetchAdminData();
        }
    } catch (error) {
        console.error("Approve error:", error);
    }
  };

  const rejectUser = async (userId) => {
    try {
        const response = await fetch(`${API_URL}/admin/users/${userId}/reject`, {
            method: "POST",
        });
        if (response.ok) {
            // Refresh lists
            fetchAdminData();
        }
    } catch (error) {
        console.error("Reject error:", error);
    }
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
    rejectUser,
    refreshAdminData: fetchAdminData
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
