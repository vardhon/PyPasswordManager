from fastapi import FastAPI
import models, users, passwords
from database import engine

models.Base.metadata.create_all(bind=engine)
app = FastAPI()

@app.get("/")
def read_root():
    return {"status": "Password manager backend is running!"}

app.include_router(users.router)
app.include_router(passwords.router)
