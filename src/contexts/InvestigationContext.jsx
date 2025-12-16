import { createContext, useContext, useState, useEffect } from "react";

// Mock investigation data
const INITIAL_INVESTIGATIONS = [
  {
    id: "inv-001",
    title: "Flight AA1234 Analysis",
    flightId: "AA1234",
    date: "2025-12-15",
    status: "active",
    anomaliesCount: 3,
    aircraftType: "A320",
    userId: "auth-002"
  },
  {
    id: "inv-002",
    title: "Engine Failure Case Study",
    flightId: "UA5678",
    date: "2025-12-14",
    status: "completed",
    anomaliesCount: 5,
    aircraftType: "B737 MAX",
    userId: "auth-002"
  },
  {
    id: "inv-003",
    title: "Stall Recovery Investigation",
    flightId: "DL9012",
    date: "2025-12-12",
    status: "completed",
    anomaliesCount: 2,
    aircraftType: "A350",
    userId: "auth-002"
  },
  {
    id: "inv-004",
    title: "Sensor Malfunction Analysis",
    flightId: "SW3456",
    date: "2025-12-10",
    status: "archived",
    anomaliesCount: 1,
    aircraftType: "B777",
    userId: "auth-003"
  }
];

// Mock chat messages per investigation
const INITIAL_CHATS = {
  "inv-001": [
    {
      id: 1,
      type: "system",
      content: "Investigation started for Flight AA1234. Flight data loaded successfully."
    },
    {
      id: 2,
      type: "user",
      content: "Explain the stall warning event at 11:14:25 UTC during the cruise phase."
    },
    {
      id: 3,
      type: "assistant",
      content: "Based on the FDR data analysis, the stall warning at 11:14:25 UTC occurred due to a combination of factors:\n\n**Root Cause Analysis:**\n\n1. **Angle of Attack (AoA) Sensor Discrepancy**: The left AoA sensor showed a 12° deviation from the right sensor, triggering an erroneous stall warning.\n\n2. **Flight Parameters at Event:**\n   - Indicated Airspeed: 245 knots (normal range)\n   - Altitude: FL350\n   - Pitch: +2.3°\n   - Load Factor: 1.02g\n\n3. **System Response**: The flight computer activated stick shaker based on the faulty AoA reading, despite actual aerodynamic conditions being within normal parameters.",
      citations: [
        { source: "A320 Flight Manual", section: "Section 4.3.2 - Stall Warning System", page: "215" },
        { source: "Historic Case DB", reference: "AF447 Sensor Analysis", similarity: "87%" }
      ],
      anomalyHighlight: {
        type: "SENSOR_FAILURE",
        confidence: 0.92,
        timeRange: "11:14:25 - 11:14:43 UTC"
      }
    }
  ]
};

const InvestigationContext = createContext(null);

export const useInvestigation = () => {
  const context = useContext(InvestigationContext);
  if (!context) {
    throw new Error("useInvestigation must be used within an InvestigationProvider");
  }
  return context;
};

export const InvestigationProvider = ({ children }) => {
  const [investigations, setInvestigations] = useState(INITIAL_INVESTIGATIONS);
  const [activeInvestigation, setActiveInvestigation] = useState(null);
  const [chatMessages, setChatMessages] = useState(INITIAL_CHATS);

  // Load active investigation from storage
  useEffect(() => {
    const stored = localStorage.getItem("aero_active_investigation");
    if (stored) {
      setActiveInvestigation(stored);
    }
  }, []);

  const createInvestigation = (title, flightId, aircraftType, userId) => {
    const newInvestigation = {
      id: `inv-${Date.now()}`,
      title,
      flightId,
      date: new Date().toISOString().split('T')[0],
      status: "active",
      anomaliesCount: 0,
      aircraftType,
      userId
    };

    setInvestigations(prev => [newInvestigation, ...prev]);
    setActiveInvestigation(newInvestigation.id);
    setChatMessages(prev => ({
      ...prev,
      [newInvestigation.id]: [{
        id: 1,
        type: "system",
        content: `New investigation started: ${title}. Upload flight data or ask a question to begin analysis.`
      }]
    }));
    localStorage.setItem("aero_active_investigation", newInvestigation.id);
    
    return newInvestigation;
  };

  const selectInvestigation = (investigationId) => {
    setActiveInvestigation(investigationId);
    localStorage.setItem("aero_active_investigation", investigationId);
  };

  const addMessage = (investigationId, message) => {
    setChatMessages(prev => ({
      ...prev,
      [investigationId]: [
        ...(prev[investigationId] || []),
        { ...message, id: Date.now() }
      ]
    }));
  };

  const getInvestigationMessages = (investigationId) => {
    return chatMessages[investigationId] || [];
  };

  const getUserInvestigations = (userId) => {
    return investigations.filter(inv => inv.userId === userId);
  };

  const updateInvestigation = (investigationId, updates) => {
    setInvestigations(prev => 
      prev.map(inv => inv.id === investigationId ? { ...inv, ...updates } : inv)
    );
  };

  const value = {
    investigations,
    activeInvestigation,
    createInvestigation,
    selectInvestigation,
    addMessage,
    getInvestigationMessages,
    getUserInvestigations,
    updateInvestigation,
    getActiveInvestigationData: () => investigations.find(inv => inv.id === activeInvestigation)
  };

  return (
    <InvestigationContext.Provider value={value}>
      {children}
    </InvestigationContext.Provider>
  );
};
