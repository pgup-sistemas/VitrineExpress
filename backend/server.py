from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
import os
import uuid
from typing import List, Optional
from datetime import datetime

# Initialize FastAPI app
app = FastAPI()

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'test_database')

client = MongoClient(MONGO_URL)
db = client[DB_NAME]
products_collection = db.products
stores_collection = db.stores

# Pydantic models
class Product(BaseModel):
    id: Optional[str] = None
    nome: str
    descricao: str
    preco: float
    categoria: str = "Geral"
    imagem_url: str = ""
    ativo: bool = True
    created_at: Optional[datetime] = None

class Store(BaseModel):
    id: Optional[str] = None
    nome: str = "Minha Loja"
    descricao: str = "Catálogo de produtos"
    whatsapp: str = "69993882222"
    cor_tema: str = "#059669"
    logo_url: str = ""
    horario_funcionamento: str = "Segunda a Sexta: 8h às 18h"

# Initialize default store
@app.on_event("startup")
async def startup_event():
    # Check if default store exists, if not create one
    existing_store = stores_collection.find_one({"whatsapp": "69993882222"})
    if not existing_store:
        default_store = {
            "id": str(uuid.uuid4()),
            "nome": "Vitrine Express",
            "descricao": "Seu catálogo virtual",
            "whatsapp": "69993882222",
            "cor_tema": "#059669",
            "logo_url": "",
            "horario_funcionamento": "Segunda a Sexta: 8h às 18h",
            "created_at": datetime.now()
        }
        stores_collection.insert_one(default_store)

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Catálogo Virtual API - Funcionando!"}

# Products endpoints
@app.get("/api/products")
async def get_products():
    try:
        products = list(products_collection.find({"ativo": True}))
        for product in products:
            product["_id"] = str(product["_id"])
        return {"products": products}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/products")
async def create_product(product: Product):
    try:
        product_dict = product.dict()
        product_dict["id"] = str(uuid.uuid4())
        product_dict["created_at"] = datetime.now()
        
        result = products_collection.insert_one(product_dict)
        product_dict["_id"] = str(result.inserted_id)
        
        return {"message": "Produto criado com sucesso!", "product": product_dict}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/products/{product_id}")
async def update_product(product_id: str, product: Product):
    try:
        product_dict = product.dict()
        # Remove id from update dict to avoid overwriting it
        product_dict.pop('id', None)
        product_dict["updated_at"] = datetime.now()
        
        result = products_collection.update_one(
            {"id": product_id},
            {"$set": product_dict}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        
        return {"message": "Produto atualizado com sucesso!"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/products/{product_id}")
async def delete_product(product_id: str):
    try:
        result = products_collection.update_one(
            {"id": product_id},
            {"$set": {"ativo": False}}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        
        return {"message": "Produto removido com sucesso!"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Store endpoints
@app.get("/api/store")
async def get_store():
    try:
        store = stores_collection.find_one({"whatsapp": "69993882222"})
        if not store:
            raise HTTPException(status_code=404, detail="Loja não encontrada")
        
        store["_id"] = str(store["_id"])
        return {"store": store}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/store")
async def update_store(store: Store):
    try:
        store_dict = store.dict()
        store_dict["updated_at"] = datetime.now()
        
        result = stores_collection.update_one(
            {"whatsapp": "69993882222"},
            {"$set": store_dict},
            upsert=True
        )
        
        return {"message": "Loja atualizada com sucesso!"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# WhatsApp integration endpoint
@app.post("/api/whatsapp/order")
async def generate_whatsapp_order(product_id: str, observacoes: str = ""):
    try:
        # Get product
        product = products_collection.find_one({"id": product_id})
        if not product:
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        
        # Get store
        store = stores_collection.find_one({"whatsapp": "69993882222"})
        if not store:
            raise HTTPException(status_code=404, detail="Loja não encontrada")
        
        # Generate WhatsApp message
        message = f"Olá! Gostaria de fazer um pedido:\n\n"
        message += f"🛒 *{product['nome']}*\n"
        message += f"💰 R$ {product['preco']:.2f}\n"
        if product.get('descricao'):
            message += f"📝 {product['descricao']}\n"
        if observacoes:
            message += f"\n📋 Observações: {observacoes}\n"
        message += f"\nObrigado!"
        
        # Generate WhatsApp URL
        whatsapp_url = f"https://wa.me/55{store['whatsapp']}?text={message}"
        
        return {
            "whatsapp_url": whatsapp_url,
            "message": message
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)