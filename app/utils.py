from passlib.context import CryptContext
import base64, os
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def pass_hash(password):
    return pwd_context.hash(password)

def auth(plain_pass, hashed_pass):
    return pwd_context.verify(plain_pass, hashed_pass)


def _make_key(master_password, salt):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt.encode("utf-8") , iterations=600_000)
    return base64.urlsafe_b64encode(kdf.derive(master_password.encode()))

def encrypt(master_password, salt, password):
    key = _make_key(master_password, salt)
    return Fernet(key).encrypt(password.encode()).decode()


def decrypt(master_password, salt, encrypted_password):
    key = _make_key(master_password, salt)
    return Fernet(key).decrypt(encrypted_password.encode()).decode()