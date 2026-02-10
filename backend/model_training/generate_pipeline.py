import matplotlib.pyplot as plt
import matplotlib.patches as patches

def draw_pipeline():
    fig, ax = plt.subplots(figsize=(14, 8))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 8)
    ax.axis('off')

    # Function to draw box with text
    def draw_box(x, y, width, height, text, color='#E0F7FA', edgecolor='#006064'):
        rect = patches.FancyBboxPatch((x, y), width, height, boxstyle="round,pad=0.1", 
                                      linewidth=2, edgecolor=edgecolor, facecolor=color)
        ax.add_patch(rect)
        ax.text(x + width/2, y + height/2, text, ha='center', va='center', fontsize=10, fontweight='bold', color='#006064')
        return x + width, y + height/2

    # --- Data Sources ---
    ax.text(1.5, 7.5, "Data Sources", ha='center', fontsize=12, fontweight='bold')
    draw_box(0.5, 6.0, 2, 1, "PDF Manuals\n(Unstructured)", color='#FFEBEE', edgecolor='#B71C1C')
    draw_box(0.5, 4.0, 2, 1, "FDR Data\n(CSV/Sensor)", color='#E8F5E9', edgecolor='#1B5E20')

    # --- Processing ---
    ax.text(5, 7.5, "Processing & Indexing", ha='center', fontsize=12, fontweight='bold')
    
    # Text Pipeline
    draw_box(3.5, 6.0, 3, 1, "Text Chunking &\nPreprocessing", color='#FFF3E0', edgecolor='#E65100')
    ax.annotate("", xy=(3.5, 6.5), xytext=(2.6, 6.5), arrowprops=dict(arrowstyle="->", lw=2))
    
    draw_box(3.5, 4.0, 3, 1, "Data Cleaning &\nFeature Eng.", color='#FFF3E0', edgecolor='#E65100')
    ax.annotate("", xy=(3.5, 4.5), xytext=(2.6, 4.5), arrowprops=dict(arrowstyle="->", lw=2))

    # --- Storage / Model ---
    ax.text(9, 7.5, "Models & Storage", ha='center', fontsize=12, fontweight='bold')
    
    draw_box(7.5, 6.0, 3, 1, "FAISS Vector DB\n(Embeddings)", color='#E1F5FE', edgecolor='#01579B')
    ax.annotate("", xy=(7.5, 6.5), xytext=(6.6, 6.5), arrowprops=dict(arrowstyle="->", lw=2))
    
    draw_box(7.5, 4.0, 3, 1, "Random Forest\nClassifier", color='#E1F5FE', edgecolor='#01579B')
    ax.annotate("", xy=(7.5, 4.5), xytext=(6.6, 4.5), arrowprops=dict(arrowstyle="->", lw=2))

    # --- Inference / RAG ---
    ax.text(7, 3.0, "Inference Engine", ha='center', fontsize=12, fontweight='bold')
    
    # User Query
    draw_box(0.5, 1.5, 2, 1, "User Query", color='#F3E5F5', edgecolor='#4A148C')
    
    # RAG Logic
    draw_box(4.0, 1.0, 6, 2, "Blackbox AI Engine\n(Inference)", color='#ECEFF1', edgecolor='#263238')
    
    # Arrows to Engine
    ax.annotate("", xy=(4.0, 2.0), xytext=(2.6, 2.0), arrowprops=dict(arrowstyle="->", lw=2)) # Query -> Engine
    ax.annotate("", xy=(9.0, 3.0), xytext=(9.0, 4.0), arrowprops=dict(arrowstyle="->", lw=2, ls='--')) # Model -> Engine
    ax.annotate("", xy=(9.0, 3.0), xytext=(9.0, 6.0), arrowprops=dict(arrowstyle="->", lw=2, ls='--')) # DB -> Engine

    # Output
    draw_box(11.5, 1.5, 2, 1, "Final Response\n(Diagnostic)", color='#FFF8E1', edgecolor='#F57F17')
    ax.annotate("", xy=(11.5, 2.0), xytext=(10.0, 2.0), arrowprops=dict(arrowstyle="->", lw=2))

    plt.tight_layout()
    plt.savefig('pipeline_architecture.png', dpi=300)
    print("Saved pipeline_architecture.png")

if __name__ == "__main__":
    draw_pipeline()
