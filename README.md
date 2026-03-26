# Vectorless RAG using PageIndex

This is a full-stack academic boilerplate that explicitly demonstrates the **Reasoning-based Vectorless RAG** framework introduced by PageIndex. Instead of concealing the magic, we expose the underlying multi-step tree search functionality:

1. **Tree Generation:** Submits a document to be recursively broken down into a semantic tree.
2. **Retrieve Tree:** Fetches the actual hierarchical tree structure. 
3. **Reasoning-Based Retrieval:** Sends a search query alongside a simplified Document Tree to an LLM. Shows the LLM's thought process as it identifies precise nodes.
4. **Answer Generation:** Fetches the text for these specific nodes, constructing highly relevant context, and uses it to answer the question.

## Environment Setup

The environment components and dependencies are pre-configured. We utilize **FastAPI** on the backend and build a pristine UI in **React** via Vite.

### 1. Backend

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Activate the virtual environment (if not already active):
   ```bash
   ..\venv\Scripts\activate
   ```
3. Supply required API keys in `backend/.env`:
   ```env
   PAGEINDEX_API_KEY=your_pageindex_api_key_here
   OPENAI_API_KEY=your_openai_api_key_here
   ```
   *Since this app breaks down the unified PageIndex Chat API into smaller, LLM-based tree retrieval requests, you must provide your own `OPENAI_API_KEY` to perform the reasoning node search as shown in the Vectorless RAG Cookbook.* 

4. Start the FastAPI server (Hot reload enabled):
   ```bash
   python main.py
   ```
   *The API will run on http://localhost:8000.*

### 2. Frontend

1. Open a new terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The Web App will run on http://localhost:5173.*

## Usage Concepts Demonstrated

The app breaks down vectorless retrieval into visible sequential steps:
- **`pi_client.submit_document`**: Simulates how documents bypass vectorization and become tree structures.
- **`pi_client.get_tree`**: Demonstrates the semantic nature of node organization instead of text chunks.
- **Tree Context Search Prompting**: Passes the tree dynamically to an AI model structure, extracting localized nodes containing relevant data paths without a Vector DB lookup.
- **Context Extraction**: Joins text strictly from identified Node IDs, drastically lowering token ingestion while maintaining 100% data integrity.
