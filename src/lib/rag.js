
// Mock Knowledge Base for Offline RAG
const DOCUMENTS = [
  {
    id: "b737-fcom-8-42",
    source: "Boeing 737 FCOM",
    section: "Chapter 8 - Flight Controls",
    page: "8-42",
    content: "The elevator feel and centering unit provides simulated aerodynamic forces to the control columns. These forces increase as airspeed increases."
  },
  {
    id: "a320-fm-2-1",
    source: "A320 Flight Manual",
    section: "Section 2.1 - Normal Operations",
    page: "112",
    content: "During cruise, the aircraft maintains the selected flight level. Small deviations (±50ft) are corrected automatically by the autopilot system."
  },
  {
    id: "af447-report-sensor",
    source: "BEA AF447 Report",
    reference: "Sensor Analysis Chapter",
    content: "The obstruction of the Pitot probes by ice crystals led to inconsistent airspeed readings, causing the autopilot to disconnect and the flight control law to degrade to Alternate 2."
  },
  {
    id: "a320-stall-warning",
    source: "A320 Flight Manual",
    section: "Section 4.3.2 - Stall Warning",
    page: "215",
    content: "The stall warning consists of a cricket sound and a synthetic voice announcing 'STALL'. It is activated when the angle of attack exceeds a threshold value."
  },
  {
    id: "mh370-interim",
    source: "MH370 Interim Statement",
    reference: "Satellite Data Analysis",
    content: "Analysis of the Burst Frequency Offset (BFO) values indicates a south-bound trajectory into the southern Indian Ocean."
  },
  {
    id: "generic-fdr-params",
    source: "FAA FDR Handbook",
    section: "Parameter selection",
    content: "Mandatory parameters include Time, Pressure Altitude, Indicated Airspeed, Vertical Acceleration, Magnetic Heading, Control Column Position, Rudder Pedal Position, and Control Wheel Position."
  }
];

export const searchKnowledgeBase = async (query) => {
  // Simulate network delay for realism
  await new Promise(resolve => setTimeout(resolve, 800));

  const lowerQuery = query.toLowerCase();
  
  // Simple keyword scoring
  const scoredDocs = DOCUMENTS.map(doc => {
    let score = 0;
    const content = doc.content.toLowerCase();
    const keywords = lowerQuery.split(" ");
    
    keywords.forEach(word => {
      if (word.length > 3 && content.includes(word)) {
        score += 1;
      }
    });

    return { ...doc, score };
  });

  // Filter relevant docs
  const relevantDocs = scoredDocs.filter(d => d.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

  if (relevantDocs.length === 0) {
    // Fallback if no specific match
    return {
      content: "I've analyzed the query but couldn't find specific matches in the current offline database. However, based on general aviation forensics principles, I recommend checking the FDR raw data for any discontinuities around the timestamps of interest.",
      citations: []
    };
  }

  // Construct a response (Simulated LLM generation based on retrieved context)
  const mainDoc = relevantDocs[0];
  let responseContent = `Based on the analysis of **${mainDoc.source}** and related documents, here are the findings:\n\n`;
  
  responseContent += `**Relevant Insight:**\n${mainDoc.content}\n\n`;

  if (relevantDocs.length > 1) {
    responseContent += `**Corroborating Data:**\nAlso noted in ${relevantDocs[1].source}: "${relevantDocs[1].content.substring(0, 50)}..."\n\n`;
  }

  responseContent += `**Recommendation:**\nVerify these findings against the uploaded crash data timestamps.`;

  return {
    content: responseContent,
    citations: relevantDocs.map(d => ({
      source: d.source,
      section: d.section,
      page: d.page,
      reference: d.reference,
      similarity: `${Math.min(90 + d.score * 5, 99)}%` // Fake confidence
    }))
  };
};
