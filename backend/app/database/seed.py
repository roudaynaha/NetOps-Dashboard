from sqlalchemy.orm import Session
from ..models.models import User
from ..utils.auth import get_password_hash


def seed_db(db: Session):
    """Créer un utilisateur admin par défaut si aucun utilisateur n'existe."""
    existing = db.query(User).first()
    if not existing:
        admin = User(
            username="admin",
            email="admin@netops.local",
            hashed_password=get_password_hash("Admin@123"),
            is_active=True,
            is_admin=True
        )
        db.add(admin)
        db.commit()
        print("[OK] Utilisateur admin cree: admin / Admin@123")
    else:
        print("[INFO] Base de donnees deja initialisee")
