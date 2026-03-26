import os
import json
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from pageindex import PageIndexClient
import pageindex.utils as utils
from openai import AsyncOpenAI

load_dotenv()

app = FastAPI(title="Vectorless RAG using PageIndex API")

# Allow CORS for local frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize PageIndex and OpenAI
PAGEINDEX_API_KEY = os.getenv("PAGEINDEX_API_KEY")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

pi_client = None
if PAGEINDEX_API_KEY:
    pi_client = PageIndexClient(api_key=PAGEINDEX_API_KEY)

async def call_llm(prompt, model="gpt-4o-mini", temperature=0):
    client = AsyncOpenAI(api_key=OPENAI_API_KEY)
    response = await client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        temperature=temperature
    )
    return response.choices[0].message.content.strip()

class ChatRequest(BaseModel):
    doc_id: str
    message: str

class GenerateRequest(BaseModel):
    doc_id: str
    message: str
    node_list: list[str]

@app.get("/")
def read_root():
    return {"message": "Welcome to the Vectorless RAG Sandbox"}

@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    if not pi_client:
        raise HTTPException(status_code=500, detail="PageIndex API Key not configured.")
    file_path = f"temp_{file.filename}"
    try:
        with open(file_path, "wb") as f:
            f.write(await file.read())
        result = pi_client.submit_document(file_path)
        return {"filename": file.filename, "doc_id": result.get("doc_id"), "status": "submitted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)

@app.get("/document/{doc_id}")
def check_document_status(doc_id: str):
    if not pi_client:
        raise HTTPException(status_code=500, detail="PageIndex API Key not configured.")
    try:
        return {"doc_id": doc_id, "status": pi_client.get_document(doc_id).get("status")}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/tree/{doc_id}")
def get_document_tree(doc_id: str):
    if not pi_client:
        raise HTTPException(status_code=500, detail="API Key not configured.")
    try:
        tree = pi_client.get_tree(doc_id, node_summary=True)['result']
        return {"tree": tree}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/search_nodes")
async def search_nodes(request: ChatRequest):
    if not pi_client or not OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="API Keys not configured.")
    try:
        tree_response = pi_client.get_tree(request.doc_id, node_summary=True)
        tree = tree_response['result']
        tree_without_text = utils.remove_fields(tree.copy(), fields=['text'])
        
        search_prompt = f"""
        You are given a question and a tree structure of a document.
        Each node contains a node id, node title, and a corresponding summary.
        Your task is to find all nodes that are likely to contain the answer to the question.

        Question: {request.message}

        Document tree structure:
        {json.dumps(tree_without_text, indent=2)}

        Please reply in the following JSON format:
        {{
            "thinking": "<Your thinking process on which nodes are relevant to the question>",
            "node_list": ["node_id_1", "node_id_2"]
        }}
        Directly return the final JSON structure. Do not output anything else.
        """
        
        result = await call_llm(search_prompt)
        # Parse result text (sometimes LLMs wrap with ```json)
        result_text = result.replace("```json", "").replace("```", "").strip()
        parsed_result = json.loads(result_text)
        
        # map node details
        node_map = utils.create_node_mapping(tree)
        retrieved_nodes = []
        for n_id in parsed_result.get("node_list", []):
            if n_id in node_map:
                retrieved_nodes.append({
                    "node_id": node_map[n_id]["node_id"],
                    "title": node_map[n_id].get("title", ""),
                    "page_index": node_map[n_id].get("page_index", "")
                })
        
        return {
            "thinking": parsed_result.get("thinking", ""),
            "nodes": retrieved_nodes,
            "node_list": parsed_result.get("node_list", [])
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate_answer")
async def generate_answer(request: GenerateRequest):
    if not pi_client or not OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="API Keys not configured.")
    try:
        tree = pi_client.get_tree(request.doc_id, node_summary=True)['result']
        node_map = utils.create_node_mapping(tree)
        
        relevant_content = "\n\n".join(node_map[n_id].get("text", "") for n_id in request.node_list if n_id in node_map)
        
        answer_prompt = f"""
        Answer the question based on the context:

        Question: {request.message}
        Context: {relevant_content}

        Provide a clear, concise answer based only on the context provided.
        """
        
        answer = await call_llm(answer_prompt)
        return {
            "answer": answer,
            "context_length": len(relevant_content)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
