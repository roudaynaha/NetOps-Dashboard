# Tests backend NetOps Dashboard
import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database.database import get_db, Base

# Base de données de test SQLite
TEST_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db

Base.metadata.create_all(bind=engine)
client = TestClient(app)

# Données de test globales
AUTH_TOKEN = None
TEST_DEVICE_ID = None


def get_auth_token():
    """Créer et connecter un utilisateur test."""
    client.post("/api/auth/register", json={
        "username": "testuser",
        "email": "test@test.com",
        "password": "Test@1234"
    })
    response = client.post("/api/auth/login", json={
        "username": "testuser",
        "password": "Test@1234"
    })
    return response.json().get("access_token", "")


# ─── Tests Auth ───────────────────────────────────────────────────────────────
def test_register_user():
    """Test création d'un utilisateur."""
    response = client.post("/api/auth/register", json={
        "username": "newuser",
        "email": "new@test.com",
        "password": "Test@1234"
    })
    assert response.status_code in [200, 201, 400]  # 400 si déjà créé


def test_login():
    """Test connexion utilisateur."""
    # D'abord créer l'utilisateur
    client.post("/api/auth/register", json={
        "username": "loginuser",
        "email": "login@test.com",
        "password": "Login@1234"
    })
    response = client.post("/api/auth/login", json={
        "username": "loginuser",
        "password": "Login@1234"
    })
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_wrong_credentials():
    """Test connexion avec mauvais identifiants."""
    response = client.post("/api/auth/login", json={
        "username": "wrong",
        "password": "Wrong@1234"
    })
    assert response.status_code == 401


def test_get_me():
    """Test obtenir l'utilisateur connecté."""
    token = get_auth_token()
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert "username" in response.json()


# ─── Tests Devices ────────────────────────────────────────────────────────────
def test_create_device():
    """Test création d'un équipement."""
    token = get_auth_token()
    response = client.post(
        "/api/devices/",
        json={
            "name": "Router Test",
            "ip_address": "192.168.1.254",
            "device_type": "router",
            "location": "Salle serveur"
        },
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code in [200, 201]
    data = response.json()
    assert data["name"] == "Router Test"
    assert data["ip_address"] == "192.168.1.254"


def test_list_devices():
    """Test liste des équipements."""
    token = get_auth_token()
    response = client.get("/api/devices/", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_create_duplicate_ip():
    """Test création d'un équipement avec IP dupliquée."""
    token = get_auth_token()
    client.post(
        "/api/devices/",
        json={"name": "Device1", "ip_address": "10.0.0.1"},
        headers={"Authorization": f"Bearer {token}"}
    )
    response = client.post(
        "/api/devices/",
        json={"name": "Device2", "ip_address": "10.0.0.1"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 400


def test_update_device():
    """Test modification d'un équipement."""
    token = get_auth_token()
    create_resp = client.post(
        "/api/devices/",
        json={"name": "Switch A", "ip_address": "10.0.0.10"},
        headers={"Authorization": f"Bearer {token}"}
    )
    if create_resp.status_code in [200, 201]:
        device_id = create_resp.json()["id"]
        update_resp = client.put(
            f"/api/devices/{device_id}",
            json={"name": "Switch A Updated"},
            headers={"Authorization": f"Bearer {token}"}
        )
        assert update_resp.status_code == 200
        assert update_resp.json()["name"] == "Switch A Updated"


def test_delete_device():
    """Test suppression d'un équipement."""
    token = get_auth_token()
    create_resp = client.post(
        "/api/devices/",
        json={"name": "To Delete", "ip_address": "10.0.0.99"},
        headers={"Authorization": f"Bearer {token}"}
    )
    if create_resp.status_code in [200, 201]:
        device_id = create_resp.json()["id"]
        del_resp = client.delete(
            f"/api/devices/{device_id}",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert del_resp.status_code == 204


# ─── Tests Dashboard ──────────────────────────────────────────────────────────
def test_dashboard_stats():
    """Test statistiques du dashboard."""
    token = get_auth_token()
    response = client.get("/api/dashboard/stats", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "total_devices" in data
    assert "devices_up" in data
    assert "devices_down" in data


def test_health_check():
    """Test endpoint de santé."""
    response = client.get("/health")
    assert response.status_code == 200


def test_root():
    """Test endpoint racine."""
    response = client.get("/")
    assert response.status_code == 200
