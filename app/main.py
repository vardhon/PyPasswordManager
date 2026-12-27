from fastapi import FastAPI
import models, users, passwords
from database import engine
from fastapi.middleware.cors import CORSMiddleware


models.Base.metadata.create_all(bind=engine)
app = FastAPI()


origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://ais-dev-axpfz63y7273xsasi7bcja-39296350931.asia-southeast1.run.app"
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

@app.get("/")
def read_root():
    return {"status": "Password manager backend is running!"}

app.include_router(users.router)
app.include_router(passwords.router)
