from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from dotenv import load_dotenv
from pydantic import BaseModel
import requests
import os

load_dotenv()

app = FastAPI()

N8N_WEBHOOK_URL = os.getenv("N8N_WEBHOOK_URL")

# Serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")


class Product(BaseModel):
    query: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/")
def home():
    return FileResponse("static/index.html")


@app.post("/products")
def compare(product: Product):
    if not N8N_WEBHOOK_URL:
        return JSONResponse(
            status_code=503,
            content={"error": "N8N_WEBHOOK_URL is not configured on this server (missing .env)"},
        )
    try:
        response = requests.post(N8N_WEBHOOK_URL, json={"query": product.query}, timeout=30)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        return JSONResponse(
            status_code=502,
            content={"error": f"n8n webhook request failed: {e}"},
        )
