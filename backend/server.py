from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from pymongo import MongoClient
import os
import uuid
import qrcode
import base64
import bcrypt
import io
from typing import List, Optional
from datetime import datetime, timedelta
from jose import JWTError, jwt
import json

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

# JWT Configuration
SECRET_KEY = "vitrine-express-secret-key-2025"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

security = HTTPBearer()

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'test_database')

client = MongoClient(MONGO_URL)
db = client[DB_NAME]
products_collection = db.products
stores_collection = db.stores
users_collection = db.users
licenses_collection = db.licenses
analytics_collection = db.analytics

# Pydantic models
class Product(BaseModel):
    id: Optional[str] = None
    nome: str
    descricao: str
    preco: float
    categoria: str = "Geral"
    imagem_url: str = ""
    estoque: int = 0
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
    endereco: str = ""
    email: str = ""
    agendamento_ativo: bool = False

class User(BaseModel):
    id: Optional[str] = None
    email: str
    password: str
    nome: str = ""
    ativo: bool = True
    created_at: Optional[datetime] = None

class License(BaseModel):
    id: Optional[str] = None
    email: str
    plano: str = "free"  # free, premium
    validade: datetime
    limite_produtos: int = 10
    ativo: bool = True

class OrderSummary(BaseModel):
    produtos: List[dict]
    observacoes: str = ""
    agendamento: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str

# Authentication functions
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Token inválido")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")
    
    user = users_collection.find_one({"email": email, "ativo": True})
    if user is None:
        raise HTTPException(status_code=401, detail="Usuário não encontrado")
    
    return user

async def check_license(user_email: str):
    license = licenses_collection.find_one({"email": user_email, "ativo": True})
    if not license:
        # Create free license for new users
        new_license = {
            "id": str(uuid.uuid4()),
            "email": user_email,
            "plano": "free",
            "validade": datetime.utcnow() + timedelta(days=30),
            "limite_produtos": 10,
            "ativo": True,
            "created_at": datetime.utcnow()
        }
        licenses_collection.insert_one(new_license)
        return new_license
    
    if license["validade"] < datetime.utcnow():
        raise HTTPException(
            status_code=403, 
            detail={
                "message": "Licença expirada! Renove seu plano para continuar usando.",
                "whatsapp": "69993882222",
                "pix": "admin@vitrine.com"
            }
        )
    
    return license

# Initialize default store and admin user
@app.on_event("startup")
async def startup_event():
    # Check if default admin exists
    admin_user = users_collection.find_one({"email": "admin@vitrine.com"})
    if not admin_user:
        default_admin = {
            "id": str(uuid.uuid4()),
            "email": "admin@vitrine.com",
            "password": hash_password("admin123"),
            "nome": "Administrador",
            "ativo": True,
            "created_at": datetime.utcnow()
        }
        users_collection.insert_one(default_admin)
    
    # Check if default store exists
    existing_store = stores_collection.find_one({"whatsapp": "69993882222"})
    if not existing_store:
        default_store = {
            "id": str(uuid.uuid4()),
            "nome": "Vitrine Express",
            "descricao": "Seu catálogo virtual personalizado",
            "whatsapp": "69993882222",
            "cor_tema": "#059669",
            "logo_url": "",
            "horario_funcionamento": "Segunda a Sexta: 8h às 18h",
            "endereco": "",
            "email": "admin@vitrine.com",
            "agendamento_ativo": False,
            "created_at": datetime.utcnow()
        }
        stores_collection.insert_one(default_store)

# Authentication endpoints
@app.post("/api/auth/login")
async def login(email: str = Form(...), password: str = Form(...)):
    user = users_collection.find_one({"email": email, "ativo": True})
    if not user or not verify_password(password, user["password"]):
        raise HTTPException(status_code=401, detail="Email ou senha incorretos")
    
    # Check license
    try:
        license = await check_license(email)
    except HTTPException as e:
        return {"error": "license_expired", "details": e.detail}
    
    access_token = create_access_token(data={"sub": user["email"]})
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "user": {
            "email": user["email"],
            "nome": user["nome"],
            "plano": license["plano"]
        }
    }

@app.post("/api/auth/register")
async def register(email: str = Form(...), password: str = Form(...), nome: str = Form(...)):
    # Check if user exists
    existing_user = users_collection.find_one({"email": email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email já cadastrado")
    
    # Create user
    new_user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "password": hash_password(password),
        "nome": nome,
        "ativo": True,
        "created_at": datetime.utcnow()
    }
    users_collection.insert_one(new_user)
    
    # Create default store for user
    default_store = {
        "id": str(uuid.uuid4()),
        "nome": f"Loja de {nome}",
        "descricao": "Meu catálogo virtual",
        "whatsapp": "69993882222",
        "cor_tema": "#059669",
        "logo_url": "",
        "horario_funcionamento": "Segunda a Sexta: 8h às 18h",
        "endereco": "",
        "email": email,
        "agendamento_ativo": False,
        "created_at": datetime.utcnow()
    }
    stores_collection.insert_one(default_store)
    
    return {"message": "Usuário criado com sucesso!"}

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Vitrine Express API - Sistema Completo!"}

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
async def create_product(
    produto: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Check license
        license = await check_license(current_user["email"])
        
        # Check product limit
        current_count = products_collection.count_documents({
            "ativo": True, 
            "owner_email": current_user["email"]
        })
        if current_count >= license["limite_produtos"]:
            raise HTTPException(
                status_code=403, 
                detail=f"Limite de {license['limite_produtos']} produtos atingido. Upgrade seu plano!"
            )
        
        product_data = json.loads(produto)
        product_dict = product_data.copy()
        product_dict["id"] = str(uuid.uuid4())
        product_dict["owner_email"] = current_user["email"]
        product_dict["created_at"] = datetime.utcnow()
        
        result = products_collection.insert_one(product_dict)
        product_dict["_id"] = str(result.inserted_id)
        
        return {"message": "Produto criado com sucesso!", "product": product_dict}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/products/upload-image")
async def upload_image(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        # Create uploads directory if it doesn't exist
        os.makedirs("/app/uploads", exist_ok=True)
        
        # Generate unique filename
        file_extension = file.filename.split(".")[-1]
        filename = f"{uuid.uuid4()}.{file_extension}"
        file_path = f"/app/uploads/{filename}"
        
        # Save file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Return URL
        file_url = f"/uploads/{filename}"
        return {"image_url": file_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/products/{product_id}")
async def update_product(
    product_id: str, 
    produto: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    try:
        product_data = json.loads(produto)
        product_data.pop('id', None)
        product_data["updated_at"] = datetime.utcnow()
        
        result = products_collection.update_one(
            {"id": product_id, "owner_email": current_user["email"]},
            {"$set": product_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        
        return {"message": "Produto atualizado com sucesso!"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/products/{product_id}")
async def delete_product(product_id: str, current_user: dict = Depends(get_current_user)):
    try:
        result = products_collection.update_one(
            {"id": product_id, "owner_email": current_user["email"]},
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
async def get_store(store_email: str = Query(None)):
    try:
        if store_email:
            store = stores_collection.find_one({"email": store_email})
        else:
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
async def update_store(loja: str = Form(...), current_user: dict = Depends(get_current_user)):
    try:
        store_data = json.loads(loja)
        store_data["updated_at"] = datetime.utcnow()
        
        result = stores_collection.update_one(
            {"email": current_user["email"]},
            {"$set": store_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Loja não encontrada")
        
        return {"message": "Loja atualizada com sucesso!"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# QR Code endpoint
@app.get("/api/store/qrcode")
async def generate_qr_code(store_email: str = Query(...)):
    try:
        # Get frontend URL from environment
        frontend_url = "https://0211e7de-76a7-4ab8-ac44-4f17817c3283.preview.emergentagent.com"
        store_url = f"{frontend_url}?loja={store_email}"
        
        # Generate QR code
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(store_url)
        qr.make(fit=True)
        
        # Create QR code image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        img_str = base64.b64encode(buffer.getvalue()).decode()
        
        return {
            "qr_code": f"data:image/png;base64,{img_str}",
            "store_url": store_url
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# WhatsApp integration endpoint
@app.post("/api/whatsapp/order")
async def generate_whatsapp_order(
    product_id: str = Query(...), 
    observacoes: str = Query(""),
    agendamento: str = Query("")
):
    try:
        # Get product
        product = products_collection.find_one({"id": product_id})
        if not product:
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        
        # Get store by owner email
        store = stores_collection.find_one({"email": product.get("owner_email", "admin@vitrine.com")})
        if not store:
            store = stores_collection.find_one({"whatsapp": "69993882222"})
        
        # Generate WhatsApp message
        message = f"Olá! Gostaria de fazer um pedido:\n\n"
        message += f"🛒 *{product['nome']}*\n"
        message += f"💰 R$ {product['preco']:.2f}\n"
        if product.get('descricao'):
            message += f"📝 {product['descricao']}\n"
        if observacoes:
            message += f"\n📋 Observações: {observacoes}\n"
        if agendamento:
            message += f"📅 Agendamento: {agendamento}\n"
        message += f"\nObrigado!"
        
        # Generate WhatsApp URL
        whatsapp_url = f"https://wa.me/55{store['whatsapp']}?text={message}"
        
        # Log analytics
        analytics_collection.insert_one({
            "id": str(uuid.uuid4()),
            "product_id": product_id,
            "store_email": store.get("email", "admin@vitrine.com"),
            "action": "whatsapp_click",
            "timestamp": datetime.utcnow()
        })
        
        return {
            "whatsapp_url": whatsapp_url,
            "message": message
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/whatsapp/order-summary")
async def generate_whatsapp_order_summary(order: OrderSummary):
    try:
        if not order.produtos:
            raise HTTPException(status_code=400, detail="Nenhum produto no pedido")
        
        # Get first product to determine store
        first_product = products_collection.find_one({"id": order.produtos[0].get("id")})
        if not first_product:
            raise HTTPException(status_code=404, detail="Produto não encontrado")
        
        store = stores_collection.find_one({"email": first_product.get("owner_email", "admin@vitrine.com")})
        if not store:
            store = stores_collection.find_one({"whatsapp": "69993882222"})
        
        # Generate summary message
        message = f"Olá! Gostaria de fazer um pedido:\n\n"
        
        total = 0
        for item in order.produtos:
            message += f"🛒 *{item['nome']}*\n"
            message += f"💰 R$ {item['preco']:.2f} x {item['quantidade']}\n"
            total += item['preco'] * item['quantidade']
            message += f"💵 Subtotal: R$ {(item['preco'] * item['quantidade']):.2f}\n\n"
        
        message += f"🧾 *TOTAL: R$ {total:.2f}*\n\n"
        
        if order.observacoes:
            message += f"📋 Observações: {order.observacoes}\n"
        if order.agendamento:
            message += f"📅 Agendamento: {order.agendamento}\n"
        
        message += f"\nObrigado!"
        
        # Generate WhatsApp URL
        whatsapp_url = f"https://wa.me/55{store['whatsapp']}?text={message}"
        
        return {
            "whatsapp_url": whatsapp_url,
            "message": message,
            "total": total
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Analytics endpoint
@app.get("/api/analytics")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    try:
        # Get analytics for user's store
        analytics = list(analytics_collection.find({
            "store_email": current_user["email"]
        }).sort("timestamp", -1).limit(100))
        
        # Count products
        products_count = products_collection.count_documents({
            "owner_email": current_user["email"],
            "ativo": True
        })
        
        # Count WhatsApp clicks today
        today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        clicks_today = analytics_collection.count_documents({
            "store_email": current_user["email"],
            "action": "whatsapp_click",
            "timestamp": {"$gte": today}
        })
        
        return {
            "products_count": products_count,
            "clicks_today": clicks_today,
            "recent_activity": [
                {
                    "action": item["action"],
                    "timestamp": item["timestamp"],
                    "product_id": item.get("product_id", "")
                } for item in analytics
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Mount static files for uploaded images
app.mount("/uploads", StaticFiles(directory="/app/uploads"), name="uploads")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)