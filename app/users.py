from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from database import get_db
import models, utils, schemas, oauth2, base64, os

router = APIRouter(prefix='/users', tags=['Users'])

@router.post("/signup")
def signup(user: schemas.Users, db: Session = Depends(get_db)):
    user.password = utils.pass_hash(user.password)
    new_user = models.users(**user.model_dump())
    salt = base64.b64encode(os.urandom(16)).decode()
    new_user.encryption_salt = salt
    if db.query(models.users).filter(models.users.email == user.email).first():
          raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="User already exists! Please login.")
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    result = db.query(models.users).filter(models.users.email == user.email).first()
    access_token = oauth2.create_access_token({"user_id": result.id})
    return {"id": new_user.id, "email": new_user.email, "access_token": access_token, "token_type": "bearer"}

@router.post("/login")
def login(user: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    result = db.query(models.users).filter(models.users.email == user.username).first()
    if result and utils.auth(user.password, result.password):
        access_token = oauth2.create_access_token({"user_id": result.id})
        return {"access_token": access_token, "token_type": "bearer"}
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"User not found")
