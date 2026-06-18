from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta

from ..database.database import get_db
from ..models.models import User, Log
from ..schemas.schemas import Token, UserCreate, UserResponse, LoginRequest
from ..utils.auth import (
    verify_password, get_password_hash,
    create_access_token, get_current_active_user
)
from ..config import settings

router = APIRouter(prefix="/api/auth", tags=["Authentification"])


@router.post("/register", response_model=UserResponse, status_code=201)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Créer un nouveau compte utilisateur."""
    # Vérifier si l'utilisateur existe déjà
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(status_code=400, detail="Nom d'utilisateur déjà utilisé")
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="Email déjà utilisé")

    hashed_password = get_password_hash(user_data.password)
    user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password,
        is_admin=True  # Premier utilisateur = admin
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Log
    log = Log(user_id=user.id, action="REGISTER", description=f"Nouvel utilisateur: {user.username}", resource_type="user")
    db.add(log)
    db.commit()

    return user


@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Connexion et obtention du token JWT."""
    user = db.query(User).filter(User.username == login_data.username).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Nom d'utilisateur ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Compte désactivé")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )

    # Log
    log = Log(user_id=user.id, action="LOGIN", description=f"Connexion: {user.username}", resource_type="user")
    db.add(log)
    db.commit()

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_active_user)):
    """Obtenir les informations de l'utilisateur connecté."""
    return current_user


@router.post("/logout")
def logout(current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    """Déconnexion."""
    log = Log(user_id=current_user.id, action="LOGOUT", description=f"Déconnexion: {current_user.username}", resource_type="user")
    db.add(log)
    db.commit()
    return {"message": "Déconnexion réussie"}
