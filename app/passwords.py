from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models, utils, schemas, oauth2
from typing import Optional
from cryptography.fernet import InvalidToken

router = APIRouter(prefix='/passwords', tags=['Passwords'])

def verify_master_password(master_password, current_user):
    if not utils.auth(master_password, current_user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect master password"
        )

@router.get("/", response_model=list[schemas.GetPassResponse])
def get_pass(db: Session = Depends(get_db), current_user: models.users = Depends(oauth2.get_current_user), search: Optional[str] = ""):
    password = db.query(models.passwords).filter(models.passwords.user_id == current_user.id).filter((models.passwords.title.contains(search)) | (models.passwords.website_url.contains(search))).all()
    return password

# @router.get("/{id}", response_model=schemas.GetPassResponseOne)
# def get_pass(pass_table: schemas.GetPassRequest, id: int, db: Session = Depends(get_db), current_user: models.users = Depends(oauth2.get_current_user)):
#     passwords = db.query(models.passwords).filter(models.passwords.user_id == current_user.id, models.passwords.id == id).first()
#     if not passwords:
#         raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Password with id: {id} not found")
#     try:
#         passwords.password = utils.decrypt(pass_table.master_password, current_user.encryption_salt, passwords.password)
#     except InvalidToken:
#         raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect master password")
#     return passwords


@router.get("/{id}", response_model=schemas.GetPassResponseOne)
@router.post("/{id}/decrypt", response_model=schemas.GetPassResponseOne)
def decrypt_pass(pass_table: schemas.GetPassRequest, id: int, db: Session = Depends(get_db), current_user: models.users = Depends(oauth2.get_current_user)):
    passwords = db.query(models.passwords).filter(models.passwords.user_id == current_user.id, models.passwords.id == id).first()
    if not passwords:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Password with id: {id} not found")
    try:
        decrypted_password = utils.decrypt(pass_table.master_password, current_user.encryption_salt, passwords.password)
    except InvalidToken:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect master password")
    response = schemas.GetPassResponseOne.model_validate(passwords, from_attributes=True)
    return response.model_copy(update={"password": decrypted_password})


@router.post("/")
def post_pass(pass_table: schemas.Passwords, db: Session = Depends(get_db), current_user: models.users = Depends(oauth2.get_current_user)):
    verify_master_password(pass_table.master_password, current_user)
    pass_table.password = utils.encrypt(pass_table.master_password, current_user.encryption_salt, pass_table.password)
    new_pass = models.passwords(user_id=current_user.id, **pass_table.model_dump(exclude={"master_password"}))
    db.add(new_pass)
    db.commit()
    db.refresh(new_pass)
    return new_pass

@router.put("/{id}")
def update_pass(user: schemas.Passwords, id: int, db: Session = Depends(get_db), current_user: models.users = Depends(oauth2.get_current_user)):
    query = db.query(models.passwords).filter(models.passwords.id == id, models.passwords.user_id == current_user.id)
    if not query.first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"The password with id: {id} not found")
    verify_master_password(user.master_password, current_user)
    user.password = utils.encrypt(user.master_password, current_user.encryption_salt, user.password)
    query.update(user.model_dump(exclude={"master_password"}))
    db.commit()
    return query.first()

@router.delete("/{id}", status_code = status.HTTP_204_NO_CONTENT)
def delete_pass(id: int, db: Session = Depends(get_db), current_user: models.users = Depends(oauth2.get_current_user)):
    query = db.query(models.passwords).filter(models.passwords.id == id, models.passwords.user_id == current_user.id)
    if not query.first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"The password with id: {id} not found")
    query.delete()
    db.commit()
