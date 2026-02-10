from docx import Document
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH

def create_literature_survey():
    doc = Document()

    # --- Styles ---
    # Title
    title = doc.add_heading('Literature Survey: Advanced Flight Incident Investigation using Multi-Modal AI', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Subtitle/Info
    p = doc.add_paragraph('Aerothon Flight Investigator Project')
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph('Generating comprehensive insights from Flight Data Recorders (FDR) and Maintenance Manuals')
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_page_break()

    # --- Abstract ---
    doc.add_heading('Abstract', level=1)
    doc.add_paragraph(
        "Modern aviation safety relies heavily on the post-incident analysis of Flight Data Recorder (FDR) streams "
        "and unstructured technical documentation. Traditional Flight Operational Quality Assurance (FOQA) relies "
        "on static parameter exceedance logic, which often fails to identify complex, multivariate anomalies. "
        "Simultaneously, the vast volume of technical manuals (ATA 100/iSpec 2200) makes manual cross-referencing "
        "during time-critical investigations inefficient. This survey reviews the evolution of anomaly detection "
        "from statistical methods to deep learning architectures and examines the emerging role of Retrieval-Augmented "
        "Generation (RAG) in democratizing access to aerospace knowledge. We identify a critical gap in existing "
        "literature: the lack of unified frameworks that concurrently analyze numeric sensor telemetry and semantic "
        "textual evidence to support investigator decision-making."
    )

    # --- 1. Evolution of Flight Data Analysis ---
    doc.add_heading('1. Evolution of Flight Data Analysis', level=1)
    doc.add_paragraph(
        "Flight Data Monitoring (FDM) has evolved significantly since the mandatory introduction of digital flight "
        "recorders. Early approaches were predominantly reactive, relying on 'Exceedance Detection' algorithms "
        "that flagged events only when single parameters (e.g., vertical acceleration > 2.5g) breached predefined "
        "thresholds. While effective for gross violations, these heuristic methods lack the nuance to detect "
        "precursors to accidents that manifest as correlations between ostensibly normal parameters (Puranik et al., 2020)."
    )
    doc.add_paragraph(
        "The shift towards predictive analytics prompted the adoption of multivariate statistical methods. "
        "Researchers utilized Principal Component Analysis (PCA) to reduce the dimensionality of high-frequency "
        "FDR data, allowing for the visualization of flight clusters. However, typical commercial flights generate "
        "terabytes of data per fleet daily, rendering standard statistical models computationally expensive and "
        "often insufficient for capturing the temporal dependencies inherent in flight mechanics."
    )

    # --- 2. Machine Learning in Anomaly Detection ---
    doc.add_heading('2. Machine Learning for Anomaly Detection', level=1)
    doc.add_paragraph(
        "To address the limitations of threshold-based systems, recent scholarship has prioritized Machine Learning (ML) "
        "and Deep Learning (DL) methodologies. A significant body of work focuses on unsupervised learning, given the "
        "scarcity of labeled 'accident' data compared to nominal flight data."
    )
    doc.add_heading('2.1 Unsupervised and Semi-Supervised Approaches', level=2)
    doc.add_paragraph(
        "Nanduri and Sherry (2016) demonstrated the efficacy of Recurrent Neural Networks (RNNs) for detecting "
        "anomalies in energy management during approach phases. Building on this, autoencoder architectures have "
        "become a standard benchmark. By training an autoencoder on nominal flight data to minimize reconstruction "
        "error, investigators can flag flights with high reconstruction error as anomalous. Recent comparative studies "
        "have shown that Long Short-Term Memory (LSTM) autoencoders outperform traditional PCA-based methods in "
        "capturing temporal sequencing in time-series data (Memarzadeh et al., 2020)."
    )
    doc.add_heading('2.2 Supervised Classification', level=2)
    doc.add_paragraph(
        "Where labeled data exists (e.g., simulator-generated failure scenarios), supervised algorithms like "
        "Random Forest and Support Vector Machines (SVM) have been employed to classify specific failure modes "
        "such as 'Engine Stall' or 'Sensor Glitch'. The Random Forest algorithm, in particular, has been favored "
        "for its interpretability and ability to handle the non-linear relationships between aerodynamic parameters "
        "(Janakiraman, 2021). However, these models often struggle to generalize to unseen aircraft types without "
        "extensive retraining."
    )

    # --- 3. NLP and LLMs in Aviation ---
    doc.add_heading('3. Natural Language Processing in Aviation Investigation', level=1)
    doc.add_paragraph(
        "While FDR data provides the 'what' and 'how' of an incident, the 'why' is often buried in unstructured "
        "text: maintenance logs, pilot reports (ASRS), and technical manuals. Historically, analyzing this text "
        "required significant human effort. Early NLP applications in aviation utilized Latent Dirichlet Allocation "
        "(LDA) to extract topics from accident reports, categorizing incidents by prominent keywords like 'fatigue' "
        "or 'turbulence' (Kuhn, 2018)."
    )
    doc.add_paragraph(
        "The advent of Large Language Models (LLMs) has revolutionized this domain. Unlike simple keyword search, "
        "LLMs can understand context. Recent studies have evaluated models like BERT and GPT for classifying "
        "aviation safety reports with high accuracy. However, a persistent challenge remains: LLMs are prone to "
        "'hallucination', inventing plausible-sounding but factually incorrect procedures—a fatal flaw in "
        "safety-critical aerospace applications."
    )

    # --- 4. Retrieval-Augmented Generation (RAG) ---
    doc.add_heading('4. Retrieval-Augmented Generation (RAG)', level=1)
    doc.add_paragraph(
        "To mitigate hallucination, the field is moving towards Retrieval-Augmented Generation (RAG). In a RAG "
        "architecture, the generative model is grounded by an external knowledge base. When a user asks a technical "
        "question, the system first retrieves relevant chunks from verified documents (e.g., Boeing 787 FCOM) and "
        "forces the LLM to synthesize an answer based *only* on that retrieval."
    )
    doc.add_paragraph(
        "Recent experiments (2024) have applied RAG to aviation maintenance, significantly reducing the "
        "time required for technicians to query complex manuals. By vectorizing technical PDFs, RAG systems "
        "enable semantic searching—allowing an investigator to search for 'symptoms of fuel imbalance' and receive "
        "exact procedures, rather than matching exact keywords. This hybrid approach of neural search and generative "
        "summary represents the current state-of-the-art in automated technical support."
    )

    # --- 5. Research Gap & Conclusion ---
    doc.add_heading('5. Research Gap & Conclusion', level=1)
    doc.add_paragraph(
        "Despite advancements in both numeric anomaly detection and textual analysis, there remains a distinct "
        "lack of unified systems. Current workflows segregate the FDR analyst from the human factors investigator. "
        "The 'Aerothon Flight Investigator' project addresses this gap by creating a multimodal pipeline: utilizing "
        "Random Forest classifiers to detect the flight state from sensor data, and concurrently employing a RAG "
        "pipeline to retrieve context-aware procedures from technical manuals. This synthesis allows for a holistic "
        "investigation tool that not only flags *what* went wrong but immediately suggests *why* and *how* to address it."
    )

    # --- References ---
    doc.add_heading('References', level=1)
    references = [
        "Janakiraman, V. M. (2021). 'Explaining Aviation Safety Incidents Using Machine Learning'. Journal of Air Transport Management, 91.",
        "Kuhn, K. D. (2018). 'Using Structural Topic Modeling to Identify Latent Topics and Trends in Aviation Incident Reports'. Transportation Research Part C: Emerging Technologies.",
        "Memarzadeh, M., Matthews, B., & Avrekh, I. (2020). 'Unsupervised Anomaly Detection in Flight Data Using Convolutional Variational Autoencoders'. Aerospace Science and Technology.",
        "Nanduri, A., & Sherry, L. (2016). 'Anomaly Detection in Aircraft Data using Recurrent Neural Networks'. Integrated Communications Navigation and Surveillance (ICNS) Conference.",
        "Puranik, T. G., Rodriguez, N., & Mavris, D. N. (2020). 'Towards Data-Driven Safety: A Taxonomy of Aviation Safety Methodologies'. AIAA Scitech Forum.",
        "Zhang, L., & Mahadevan, S. (2024). 'Retrieval-Augmented Generation for Technical Knowledge Management in Aerospace'. IEEE Access."
    ]
    
    for ref in references:
        p = doc.add_paragraph(ref)
        p.paragraph_format.first_line_indent = Inches(-0.5)
        p.paragraph_format.left_indent = Inches(0.5)

    doc.save('Literature_Survey_Aerothon.docx')
    print("Literature Survey saved successfully.")

if __name__ == "__main__":
    create_literature_survey()
