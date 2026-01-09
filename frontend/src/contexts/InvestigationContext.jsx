import { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";

const InvestigationContext = createContext(null);
const API_URL = "http://localhost:8000";

export const useInvestigation = () => {
  const context = useContext(InvestigationContext);
  if (!context) {
    throw new Error("useInvestigation must be used within an InvestigationProvider");
  }
  return context;
};

export const InvestigationProvider = ({ children }) => {
  const { user } = useAuth();
  const [investigations, setInvestigations] = useState([]);
  const [activeInvestigation, setActiveInvestigation] = useState(null);
  const [chatMessages, setChatMessages] = useState({});

  // Load investigations when user is available
  useEffect(() => {
    if (user?.id) {
      fetchInvestigations(user.id);
    } else {
        setInvestigations([]);
    }
  }, [user]);

  // Load active investigation from storage or recover it
  useEffect(() => {
    const stored = localStorage.getItem("aero_active_investigation");
    if (stored) {
      setActiveInvestigation(stored);
    }
  }, []);

  // Fetch messages when active investigation changes
  useEffect(() => {
    if (activeInvestigation) {
        fetchMessages(activeInvestigation);
    }
  }, [activeInvestigation]);

  const fetchInvestigations = async (userId) => {
      try {
          const res = await fetch(`${API_URL}/investigations?user_id=${userId}`);
          if (res.ok) {
            const data = await res.json();
            // Map backend fields to frontend expected fields if necessary
            const mapped = data.map(inv => ({
                id: inv.investigation_id,
                title: inv.title,
                flightId: inv.flight_id,
                aircraftType: inv.aircraft_type,
                userId: inv.user_id,
                status: inv.status,
                date: inv.created_at
            }));
            setInvestigations(mapped);
          }
      } catch (e) {
          console.error("Failed to fetch investigations", e);
      }
  };

  const fetchMessages = async (invId) => {
      try {
          const res = await fetch(`${API_URL}/investigations/${invId}/messages`);
          if (res.ok) {
            const data = await res.json();
            const mapped = data.map(msg => {
                let content = msg.content;
                let citations = [];
                let confidence = null;
                
                if (msg.sender_type === 'assistant') {
                    try {
                        const parsed = JSON.parse(msg.content);
                        content = parsed.answer || content;
                        confidence = parsed.confidence;
                        citations = parsed.sources?.map(s => ({
                            source: (s.type === 'manual' || s.type === 'manual_chunk' || s.type === 'system') ? 'Manual' : 'Flight Record',
                            section: s.chunk_id || s.section || 'N/A',
                            page: s.page || s.pages || s.page_number || '-',
                            reference: s.source || s.flight_id || s.reference || '-'
                        })) || [];
                    } catch (e) {
                        // Not JSON, keep as is
                    }
                }
                
                return {
                    id: msg.message_id,
                    type: msg.sender_type,
                    content: content,
                    citations: citations,
                    confidence: confidence,
                    timestamp: msg.timestamp
                };
            });
            setChatMessages(prev => ({ ...prev, [invId]: mapped }));
          }
      } catch (e) {
          console.error("Failed to fetch messages", e);
      }
  };

  const createInvestigation = async (title, flightId, aircraftType, userId) => {
      try {
        const res = await fetch(`${API_URL}/investigations`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({ title, flight_id: flightId, aircraft_type: aircraftType, user_id: userId })
        });
        
        if (!res.ok) throw new Error("Failed to create investigation");
        
        const data = await res.json();
        const newInv = {
            id: data.id,
            title, 
            flightId, 
            aircraftType, 
            userId,
            status: "active",
            date: new Date().toISOString()
        };

        setInvestigations(prev => [newInv, ...prev]);
        setActiveInvestigation(newInv.id);
        localStorage.setItem("aero_active_investigation", newInv.id);
        
        // Fetch initial system message
        fetchMessages(newInv.id);

        return newInv;
      } catch (e) {
          console.error("Create investigation failed", e);
          return null;
      }
  };

  const selectInvestigation = (investigationId) => {
    setActiveInvestigation(investigationId);
    localStorage.setItem("aero_active_investigation", investigationId);
  };

  const addMessage = async (investigationId, message) => {
    // Optimistic update
    const tempId = Date.now();
    const tempMsg = { ...message, id: tempId, timestamp: new Date().toISOString() };
    
    setChatMessages(prev => ({
      ...prev,
      [investigationId]: [...(prev[investigationId] || []), tempMsg]
    }));

    try {
      const res = await fetch(`${API_URL}/investigations/${investigationId}/chat`, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ content: message.content, sender_type: message.type })
      });
      
      const data = await res.json();
      
      if (data.response) {
           const isStructured = typeof data.response === 'object';
           const assistantMsg = { 
               id: Date.now() + 1, 
               type: "assistant", 
               content: isStructured ? data.response.answer : data.response,
               citations: isStructured ? data.response.sources?.map(s => ({
                   source: (s.type === 'manual' || s.type === 'manual_chunk') ? 'Manual' : 'Flight Record',
                   section: s.chunk_id || 'N/A',
                   page: s.pages || s.page_number || '-',
                   reference: s.flight_id || s.source || '-'
               })) : [],
               confidence: isStructured ? data.response.confidence : null,
               timestamp: new Date().toISOString() 
           };
           setChatMessages(prev => ({
               ...prev,
               [investigationId]: [...(prev[investigationId] || []), assistantMsg]
           }));
      }
      
      // Refresh messages to get true IDs / timestamps
      fetchMessages(investigationId);

    } catch (e) {
      console.error("Chat failed", e);
    }
  };

  const getInvestigationMessages = (investigationId) => {
    return chatMessages[investigationId] || [];
  };

  const getUserInvestigations = (userId) => {
    return investigations.filter(inv => inv.userId === userId);
  };

  const updateInvestigation = (investigationId, updates) => {
      // Mock update for now or implement API endpoint if needed
    setInvestigations(prev =>
      prev.map(inv => inv.id === investigationId ? { ...inv, ...updates } : inv)
    );
  };

  const renameInvestigation = async (investigationId, updates) => {
    try {
      const res = await fetch(`${API_URL}/investigations/${investigationId}`, {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(updates)
      });

      if (!res.ok) throw new Error("Failed to rename investigation");

      // Update local state
      setInvestigations(prev =>
        prev.map(inv => inv.id === investigationId ? { ...inv, ...updates } : inv)
      );
    } catch (e) {
      console.error("Rename investigation failed", e);
      throw e;
    }
  };

  const deleteInvestigation = async (investigationId) => {
    try {
      const res = await fetch(`${API_URL}/investigations/${investigationId}`, {
        method: "DELETE"
      });

      if (!res.ok) throw new Error("Failed to delete investigation");

      // Update local state
      setInvestigations(prev => prev.filter(inv => inv.id !== investigationId));

      // Clear messages for this investigation
      setChatMessages(prev => {
        const newMessages = { ...prev };
        delete newMessages[investigationId];
        return newMessages;
      });

      // If this was the active investigation, clear it
      if (activeInvestigation === investigationId) {
        setActiveInvestigation(null);
        localStorage.removeItem("aero_active_investigation");
      }
    } catch (e) {
      console.error("Delete investigation failed", e);
      throw e;
    }
  };

  const value = {
    investigations,
    activeInvestigation,
    createInvestigation,
    selectInvestigation,
    addMessage,
    getInvestigationMessages,
    getUserInvestigations,
    renameInvestigation,
    deleteInvestigation,
    updateInvestigation,
    getActiveInvestigationData: () => investigations.find(inv => inv.id === activeInvestigation)
  };

  return (
    <InvestigationContext.Provider value={value}>
      {children}
    </InvestigationContext.Provider>
  );
};
