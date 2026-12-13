from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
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
    data = {"query": product.query}
    response = requests.post(N8N_WEBHOOK_URL, json=data)
    return response.json()
