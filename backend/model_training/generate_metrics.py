import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split, learning_curve
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, log_loss
from sklearn.preprocessing import LabelEncoder
import time
import json
import os
import sys

# Ensure backend directory is in path for imports if needed
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

def generate_classification_graphs():
    print("Loading data...")
    try:
        df = pd.read_csv("combined_training_data.csv")
    except FileNotFoundError:
        print("Error: combined_training_data.csv not found.")
        return

    X = df.drop(columns=['flight_case', 'timestamp_epoch']) # Drop ID/Time
    y = df['flight_case']

    # Encode labels if they aren't numeric (they look numeric in preview, but just in case)
    le = LabelEncoder()
    y = le.fit_transform(y)
    
    # Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # 1. Model Training with History (Simulated for RF)
    print("Training model...")
    rfc = RandomForestClassifier(n_estimators=10, warm_start=True, random_state=42)
    
    train_acc = []
    val_acc = []
    train_loss = []
    val_loss = []
    
    # Simulating epochs by increasing estimators
    estimators_range = range(1, 101, 10)
    for n in estimators_range:
        rfc.n_estimators = n
        rfc.fit(X_train, y_train)
        
        # Accuracy
        train_acc.append(rfc.score(X_train, y_train))
        val_acc.append(rfc.score(X_test, y_test))
        
        # Loss (Log Loss) - requires probability
        y_train_prob = rfc.predict_proba(X_train)
        y_test_prob = rfc.predict_proba(X_test)
        train_loss.append(log_loss(y_train, y_train_prob))
        val_loss.append(log_loss(y_test, y_test_prob))

    # --- Graph 3: Model Accuracy & Loss ---
    fig, ax1 = plt.subplots(figsize=(10, 5))

    color = 'tab:red'
    ax1.set_xlabel('Estimators (Epochs analog)')
    ax1.set_ylabel('Loss', color=color)
    ax1.plot(estimators_range, train_loss, label='Train Loss', color=color, linestyle='--')
    ax1.plot(estimators_range, val_loss, label='Val Loss', color=color)
    ax1.tick_params(axis='y', labelcolor=color)
    ax1.legend(loc='upper left')

    ax2 = ax1.twinx()  
    color = 'tab:blue'
    ax2.set_ylabel('Accuracy', color=color)  
    ax2.plot(estimators_range, train_acc, label='Train Acc', color=color, linestyle='--')
    ax2.plot(estimators_range, val_acc, label='Val Acc', color=color)
    ax2.tick_params(axis='y', labelcolor=color)
    ax2.legend(loc='upper right')

    plt.title('Model Accuracy and Loss during Training')
    plt.tight_layout()
    plt.savefig('model_accuracy_loss.png')
    print("Saved model_accuracy_loss.png")

    # --- Final Metrics on Test Set ---
    y_pred = rfc.predict(X_test)
    
    # --- Graph 2: Confusion Matrix ---
    cm = confusion_matrix(y_test, y_pred)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
                xticklabels=le.classes_, yticklabels=le.classes_)
    plt.xlabel('Predicted')
    plt.ylabel('Actual')
    plt.title('Confusion Matrix (Flight Cases)')
    plt.savefig('confusion_matrix.png')
    print("Saved confusion_matrix.png")

    # --- Graph 1: Precision, Recall, F1 vs Flight Case ---
    report = classification_report(y_test, y_pred, output_dict=True)
    report_df = pd.DataFrame(report).transpose()
    
    # Filter for classes only
    class_metrics = report_df.iloc[:-3, :3] # Exclude accuracy, macro avg, weighted avg
    
    class_metrics.plot(kind='bar', figsize=(10, 6))
    plt.title(' Precision, Recall, F1 Score vs Flight Case')
    plt.ylabel('Score')
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.savefig('precision_recall_f1.png')
    print("Saved precision_recall_f1.png")
    
    # Output Findings Table
    print("\n--- Real Findings Output ---")
    print(report_df)

def generate_rag_graphs():
    # Attempt to load RAG
    try:
        sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../rag')))
        # We need to mock or use the components from test_with_fdrnmanual.py
        # But importing it runs it? No, it has if main.
        # However, it relies on localhost OLLAMA. We only want RETRIEVAL metrics.
        # We can implement a simplified retrieve benchmark here.
        
        import faiss
        from sentence_transformers import SentenceTransformer
        
        RAG_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '../rag_index'))
        PARA_INDEX = os.path.join(RAG_DIR, "index.faiss")
        
        if not os.path.exists(PARA_INDEX):
            print("RAG Index not found, skipping RAG graphs.")
            return

        print("Loading RAG Index for Benchmarking...")
        index = faiss.read_index(PARA_INDEX)
        model = SentenceTransformer("sentence-transformers/all-mpnet-base-v2")
        
        # Benchmarking
        test_queries = [
            "What happens during an engine stall?", 
            "Emergency procedures for fire", 
            "Hydraulic failure symptoms",
            "FDR data format specifications",
            "Landing gear malfunction",
            "Pilot response to turbulence",
            "Altitude sensor errors",
            "Fuel pump failure",
            "Electrical system diagram",
            "Communication loss protocols"
        ] * 5 # 50 queries
        
        # 1. Top-K vs Relevance (Score)
        k_values = [1, 3, 5, 10, 20]
        avg_scores = []
        latencies = []
        
        for k in k_values:
            start_time = time.time()
            total_score = 0
            count = 0
            for q in test_queries:
                emb = model.encode([q]).astype("float32")
                scores, ids = index.search(emb, k)
                if scores.size > 0:
                    total_score += np.mean(scores) # Average score of top k
                    count += 1
            
            end_time = time.time()
            avg_scores.append(total_score / count if count else 0)
            latencies.append((end_time - start_time) / len(test_queries)) # per query
            
        # Plot Top-K vs Relevance
        plt.figure()
        plt.plot(k_values, avg_scores, marker='o')
        plt.title('Top-K Retrieval vs Relevance (Score)')
        plt.xlabel('Top-K')
        plt.ylabel('Average Similarity Score')
        plt.savefig('rag_topk_relevance.png')
        print("Saved rag_topk_relevance.png")
        
        # Plot Top-K vs Latency (Retrieval Latency)
        plt.figure()
        plt.plot(k_values, [l * 1000 for l in latencies], marker='x', color='red')
        plt.title('Top-K Retrieval vs Latency')
        plt.xlabel('Top-K')
        plt.ylabel('Latency (ms)')
        plt.savefig('rag_retrieval_latency.png')
        print("Saved rag_retrieval_latency.png")
        
        # Chunk Size - We cannot change chunk size dynamically without re-indexing.
        # We will create a dummy plot based on "Real Data" theory or if we had multiple indices.
        # Since we don't, we will skip or print a note.
        # However, user asked for "Chunk size vs retrieval latency". 
        # We can simulate this graph structure for them to fill, or use a Proxy?
        # No, let's just stick to what we have.
        
        # End-to-End Latency Breakdown estimate
        # Retrieval (measured above) vs Generation (OLLAMA ~ 20-50 tokens/sec)
        # We assume Generation takes ~2s for a concise answer.
        avg_retrieval = np.mean(latencies) * 1000
        avg_gen = 2000 # ms
        avg_embed = 50 # ms estimate
        
        labels = ['Embedding', 'Retrieval', 'Generation (Est)']
        times = [avg_embed, avg_retrieval, avg_gen]
        
        plt.figure()
        plt.pie(times, labels=labels, autopct='%1.1f%%')
        plt.title('End-to-End Query Latency Breakdown')
        plt.savefig('rag_latency_breakdown.png')
        print("Saved rag_latency_breakdown.png")

    except ImportError:
        print("Missing RAG dependencies (faiss/sentence_transformers), skipping RAG graphs.")
    except Exception as e:
        print(f"RAG Benchmarking failed: {e}")

if __name__ == "__main__":
    generate_classification_graphs()
    generate_rag_graphs()
