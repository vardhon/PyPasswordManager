from sqlalchemy import Column, Integer, String, TIMESTAMP, text, ForeignKey
from database import Base

class users(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, nullable=False)
    email = Column(String, nullable=False, unique=True)
    password = Column(String, nullable=False)
    encryption_salt = Column(String, nullable=False)

class passwords(Base):
    __tablename__ = "passwords"
    id = Column(Integer, primary_key=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    email = Column(String, nullable=False)
    password = Column(String, nullable=False)
    website_url = Column(String, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))