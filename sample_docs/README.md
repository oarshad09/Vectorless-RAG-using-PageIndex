# Sample Documents & Testing Scenarios

To help you understand the power of **Reasoning-based Vectorless RAG** vs traditional Vector Databases, I have downloaded the **DeepSeek R1 Architecture Paper** (`deepseek-r1-paper.pdf`) into this folder.

Upload this document in the App UI (Step 1). Once the tree is generated (Step 2), try these specific queries at Step 3 to see how the system reasons through the document tree.

### 🌟 Scenario 1: Section-Specific Extractions
**The Question:**
> "Please summarize only the contents found under Section 2.2 (DeepSeek-R1-Zero)."

**Why this tests Vectorless RAG:**
A standard Vector Database (like Chroma or Pinecone) heavily struggles with this because "chunks" of text lose structural awareness. It might retrieve highly semantic matches from *other* sections if they sound similar to Section 2.2.
**What to look for in Step 3:**
Notice how the LLM "Thinking" process decides it needs exactly the node mapped to `2.2. DeepSeek-R1-Zero` alongside its direct child nodes (e.g., `2.2.1. Reinforcement Learning Algorithm`, etc.). The provided answer (Step 4) will concisely pull *only* from that branch of the tree!

### 🌟 Scenario 2: Multi-Hop Structural Comparison
**The Question:**
> "How does the evaluation of DeepSeek-R1 compare to the evaluation of the Distilled Models?"

**Why this tests Vectorless RAG:**
Traditionally, getting accurate comparisons requires chunk cross-matching and is highly error-prone. The PageIndex tree provides structural boundaries.
**What to look for in Step 3:**
The LLM will notice two distinct tree nodes mapping to these topics—most likely Node 3.1 (`DeepSeek-R1 Evaluation`) and Node 3.2 (`Distilled Model Evaluation`). Rather than blind mathematical vectors attempting to find similarities, the system literally extracts both chapters like a human and compares them side-by-side.

### 🌟 Scenario 3: Identifying the Conclusion
**The Question:**
> "What are the overall conclusions or future limitations?"

**Why this tests Vectorless RAG:**
A vector database often gets confused when asked for high-level summaries because mathematical embeddings of the word "conclusion" might appear randomly throughout a document.
**What to look for in Step 3:**
The LLM identifies that the answer lies in precisely one spot: Node 5 (`Conclusion, Limitations, and Future Work`). It skips all other technical content entirely.
