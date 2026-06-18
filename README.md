# NetOps Dashboard

> Application Web de supervision et gestion d'équipements réseau avec automatisation DevOps

[![CI/CD](https://github.com/roudaynaha/NetOps-Dashboard/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/roudaynaha/NetOps-Dashboard/actions)

## 📋 Description

**NetOps Dashboard** est une solution complète de supervision réseau permettant à un administrateur de :

- 📋 **Gérer un inventaire** d'équipements réseau (routeurs, switches, firewalls, serveurs...)
- 📡 **Vérifier automatiquement** la disponibilité via ping
- 🌍 **Obtenir des informations** sur les adresses IP (pays, ville, ISP)
- 📊 **Visualiser** l'état du réseau avec des graphiques interactifs
- 🚀 **Déployer automatiquement** grâce aux outils DevOps

## 🏗️ Architecture

```
Frontend React (Vite + Tailwind CSS)
         │
         ▼
Backend FastAPI (Python)
         │
    ┌────┴────┐
    ▼         ▼
PostgreSQL   ip-api.com
```

## 🛠️ Technologies

| Couche | Technologie | Rôle |
|--------|-------------|------|
| Frontend | React + Vite + Tailwind CSS | Interface utilisateur |
| Backend | FastAPI + Python | API REST |
| Base de données | PostgreSQL | Stockage des données |
| ORM | SQLAlchemy | Communication DB |
| Auth | JWT + bcrypt | Sécurité |
| DevOps | Docker + Docker Compose | Conteneurisation |
| Automatisation | Bash + Ansible | Déploiement |
| CI/CD | GitHub Actions | Pipeline |
| Tests | Pytest | Tests backend |

## 🚀 Démarrage rapide

### Avec Docker Compose (recommandé)

```bash
# Cloner le projet
git clone https://github.com/roudaynaha/NetOps-Dashboard.git
cd NetOps-Dashboard

# Lancer tous les services
docker compose up -d

# Accéder à l'application
# Frontend: http://localhost:3000
# API:      http://localhost:8000
# Docs API: http://localhost:8000/docs
```

### Avec le script de déploiement

```bash
bash scripts/deploy.sh
```

### En développement

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend (nouveau terminal)
cd frontend
npm install
npm run dev
```

## 👤 Compte par défaut

| Champ | Valeur |
|-------|--------|
| Utilisateur | `admin` |
| Mot de passe | `Admin@123` |

## 📁 Structure du projet

```
netops-dashboard/
├── backend/
│   ├── app/
│   │   ├── models/        # Modèles SQLAlchemy
│   │   ├── schemas/       # Schémas Pydantic
│   │   ├── routers/       # Endpoints FastAPI
│   │   ├── services/      # Logique métier (ping, IP info)
│   │   ├── database/      # Connexion + seed
│   │   └── utils/         # Auth JWT
│   ├── tests/             # Tests Pytest
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/    # Layout, composants réutilisables
│   │   ├── pages/         # Dashboard, Devices, Monitoring, Logs
│   │   ├── services/      # API Axios
│   │   └── hooks/         # useAuth
│   └── Dockerfile
├── database/
│   └── init.sql           # Script d'initialisation
├── ansible/
│   ├── deploy.yml         # Playbook de déploiement
│   └── inventory.ini
├── scripts/
│   └── deploy.sh          # Script Bash
├── .github/
│   └── workflows/
│       └── ci-cd.yml      # Pipeline GitHub Actions
└── docker-compose.yml
```

## 🔌 API Endpoints

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/login` | Connexion |
| POST | `/api/auth/register` | Inscription |
| GET | `/api/auth/me` | Profil utilisateur |
| GET | `/api/devices/` | Liste des équipements |
| POST | `/api/devices/` | Créer un équipement |
| PUT | `/api/devices/{id}` | Modifier un équipement |
| DELETE | `/api/devices/{id}` | Supprimer un équipement |
| POST | `/api/devices/{id}/ping` | Pinger un équipement |
| GET | `/api/devices/{id}/ip-info` | Infos IP |
| POST | `/api/monitoring/check-all` | Vérifier tous les équipements |
| GET | `/api/monitoring/status` | Statut global |
| GET | `/api/monitoring/alerts` | Alertes DOWN |
| GET | `/api/dashboard/stats` | Statistiques tableau de bord |
| GET | `/api/dashboard/logs` | Journaux d'activité |

## 🧪 Tests

```bash
cd backend
pytest tests/ -v
```

## 🐳 Docker

```bash
# Build et démarrage
docker compose up -d

# Arrêt
docker compose down

# Logs
docker compose logs -f backend

# Status
docker compose ps
```

## 🤖 Ansible

```bash
# Installer les dépendances
cd ansible
ansible-galaxy collection install community.docker

# Déployer
ansible-playbook -i inventory.ini deploy.yml
```

## 📊 Fonctionnalités

### Module 1 — Authentification
- ✅ Connexion / Déconnexion
- ✅ JWT Token
- ✅ Protection des routes

### Module 2 — Gestion des équipements
- ✅ Ajouter / Modifier / Supprimer
- ✅ Recherche et filtres
- ✅ Types: Router, Switch, Firewall, Server, AP

### Module 3 — Monitoring
- ✅ Ping automatique (UP/DOWN)
- ✅ Temps de réponse
- ✅ Historique des états

### Module 4 — Informations IP
- ✅ Intégration ip-api.com
- ✅ Pays, Ville, ISP, Coordonnées GPS

### Module 5 — Dashboard
- ✅ Statistiques globales
- ✅ Graphiques (camembert, histogramme, courbe)
- ✅ Alertes en temps réel

### Module 6 — Journalisation
- ✅ Historique de toutes les actions
- ✅ Horodatage précis

## 📝 Licence

MIT License — © 2024 NetOps Dashboard
