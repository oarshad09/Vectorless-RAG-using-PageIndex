import { useState } from 'react';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [docId, setDocId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Core State
  const [treeStructure, setTreeStructure] = useState(null);
  const [query, setQuery] = useState('');
  const [thinking, setThinking] = useState('');
  const [retrievedNodes, setRetrievedNodes] = useState([]);
  const [answer, setAnswer] = useState('');
  
  // Process State
  const [step, setStep] = useState(0); // 0=Upload, 1=Tree, 2=Search, 3=Answer

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) setFile(e.target.files[0]);
  };

  const pollStatus = async (id) => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/document/${id}`);
        const data = await res.json();
        if (data.status === 'completed') {
          setStatus('Ready!');
          setStep(1);
          clearInterval(interval);
        } else if (data.status === 'failed') {
          setStatus('Processing failed.');
          clearInterval(interval);
        }
      } catch (err) { }
    }, 5000);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setStatus('Uploading...');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setDocId(data.doc_id);
        setStatus('Processing in Cloud (Generating Tree)...');
        pollStatus(data.doc_id);
      } else {
        setStatus(`Error: ${data.detail}`);
      }
    } catch (err) {
      setStatus(`Failed: ${err.message}`);
    }
    setLoading(false);
  };

  const fetchTree = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/tree/${docId}`);
      const data = await res.json();
      if (res.ok) {
        setTreeStructure(data.tree);
        setStep(2);
      }
    } catch(err) { }
    setLoading(false);
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setThinking('');
    setRetrievedNodes([]);
    setAnswer('');
    try {
      const res = await fetch('http://localhost:8000/search_nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc_id: docId, message: query }),
      });
      const data = await res.json();
      if (res.ok) {
        setThinking(data.thinking);
        setRetrievedNodes(data.nodes);
        setStep(3);
      }
    } catch (err) {}
    setLoading(false);
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/generate_answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          doc_id: docId, 
          message: query,
          node_list: retrievedNodes.map(n => n.node_id)
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAnswer(data.answer);
      }
    } catch (err) {}
    setLoading(false);
  };

  const renderTree = (nodes, level = 0) => {
    if (!nodes || nodes.length === 0) return null;
    return (
      <ul className="tree-list">
        {nodes.map(node => (
          <li key={node.node_id} style={{ marginLeft: level * 15 }}>
            <span className="tree-node">📄 {node.title || 'Root'}</span>
            {renderTree(node.nodes, level + 1)}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Vectorless RAG using PageIndex</h1>
        <p>text-based retrieval without embeddings</p>
      </header>

      <div className="steps-container">
        {/* Step 1 */}
        <div className={`step-card glass-panel ${step >= 0 ? 'active' : 'inactive'}`}>
          <h2>Step 1: Document Upload & Tree Generation</h2>
          <p className="hint">We upload a document to PageIndex, which restructures it recursively into a semantic tree rather than artificial blocks.</p>
          <div className="file-input-wrapper">
            <input type="file" onChange={handleFileChange} id="file-upload" />
            <label htmlFor="file-upload" className="btn file-btn">
              {file ? file.name : 'Choose File'}
            </label>
            <button onClick={handleUpload} disabled={!file || loading || docId} className="btn primary-btn">
              {docId ? 'Uploaded' : 'Upload File'}
            </button>
          </div>
          {status && <div className="status-indicator">[{status}] {docId && `(ID: ${docId})`}</div>}
        </div>

        {/* Step 2 */}
        <div className={`step-card glass-panel ${step >= 1 ? 'active' : 'inactive'}`}>
          <h2>Step 2: Inspect Tree Structure</h2>
          <p className="hint">Retrieve the generated node tree array to conceptualize what the LLM will reason upon.</p>
          <button onClick={fetchTree} disabled={step < 1 || loading} className="btn primary-btn mb-1">
            Fetch Tree Structure
          </button>
          {treeStructure && (
            <div className="tree-viewer">
              {renderTree(treeStructure)}
            </div>
          )}
        </div>

        {/* Step 3 */}
        <div className={`step-card glass-panel ${step >= 2 ? 'active' : 'inactive'}`}>
          <h2>Step 3: Reasoning-Based Retrieval</h2>
          <p className="hint">An LLM is provided the query and the tree. It reasons and returns relevant Node IDs.</p>
          <div className="chat-input-area mb-1">
            <input type="text" placeholder="What is this document about?" value={query} onChange={e => setQuery(e.target.value)} disabled={step < 2}/>
            <button onClick={handleSearch} disabled={step < 2 || loading} className="btn primary-btn">Search Tree</button>
          </div>
          {thinking && (
            <div className="reasoning-box">
              <h4>🧠 LLM Thinking Process</h4>
              <p>{thinking}</p>
              <h4>📍 Retrieved Nodes</h4>
              <ul>
                {retrievedNodes.map(n => <li key={n.node_id}>{n.title} (Page: {n.page_index})</li>)}
              </ul>
            </div>
          )}
        </div>

        {/* Step 4 */}
        <div className={`step-card glass-panel ${step >= 3 ? 'active' : 'inactive'}`}>
          <h2>Step 4: Answer Generation</h2>
          <p className="hint">Read the actual text of the retrieved nodes and feed it to the LLM to generate the final answer.</p>
          <button onClick={handleGenerate} disabled={step < 3 || loading} className="btn primary-btn mb-1">
            Generate Final Answer
          </button>
          {answer && (
            <div className="final-answer-box">
              <h4>✨ Answer</h4>
              <p>{answer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
