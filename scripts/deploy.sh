#!/bin/bash
# ============================================================
#  deploy.sh — Script de déploiement NetOps Dashboard
# ============================================================

set -e  # Arrêter en cas d'erreur

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info()    { echo -e "${BLUE}[INFO]${NC}  $1"; }
log_success() { echo -e "${GREEN}[OK]${NC}    $1"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC}  $1"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

echo ""
echo -e "${BLUE}╔══════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     NetOps Dashboard — Déploiement       ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════╝${NC}"
echo ""

# ── 1. Vérifications prérequis ───────────────────────────────
log_info "Vérification des prérequis..."

command -v docker >/dev/null 2>&1 || log_error "Docker n'est pas installé"
command -v docker-compose >/dev/null 2>&1 || docker compose version >/dev/null 2>&1 || log_error "Docker Compose n'est pas installé"

log_success "Docker: $(docker --version)"

# ── 2. Variables ─────────────────────────────────────────────
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${PROJECT_DIR}/.env"

log_info "Répertoire projet: ${PROJECT_DIR}"

# ── 3. Arrêter les conteneurs existants ──────────────────────
log_info "Arrêt des conteneurs existants..."
cd "${PROJECT_DIR}"
docker compose down --remove-orphans 2>/dev/null || true
log_success "Conteneurs arrêtés"

# ── 4. Build des images ───────────────────────────────────────
log_info "Construction des images Docker..."
docker compose build --no-cache
log_success "Images construites avec succès"

# ── 5. Démarrage des services ────────────────────────────────
log_info "Démarrage des services..."
docker compose up -d
log_success "Services démarrés"

# ── 6. Attendre PostgreSQL ───────────────────────────────────
log_info "Attente de PostgreSQL..."
MAX_TRIES=30
TRIES=0
while ! docker compose exec -T postgres pg_isready -U netops -d netops_db > /dev/null 2>&1; do
    TRIES=$((TRIES+1))
    if [ $TRIES -ge $MAX_TRIES ]; then
        log_error "PostgreSQL ne démarre pas"
    fi
    echo -n "."
    sleep 2
done
echo ""
log_success "PostgreSQL est prêt"

# ── 7. Attendre le Backend ───────────────────────────────────
log_info "Attente du backend FastAPI..."
TRIES=0
while ! curl -sf http://localhost:8000/health > /dev/null 2>&1; do
    TRIES=$((TRIES+1))
    if [ $TRIES -ge 20 ]; then
        log_warn "Backend lent à démarrer, vérifiez les logs: docker compose logs backend"
        break
    fi
    echo -n "."
    sleep 3
done
echo ""
log_success "Backend opérationnel"

# ── 8. Statut final ──────────────────────────────────────────
echo ""
log_info "État des conteneurs:"
docker compose ps

echo ""
log_success "Déploiement terminé !"
echo ""
echo -e "${GREEN}🌐 Application disponible:${NC}"
echo -e "   Frontend:  http://localhost:3000"
echo -e "   Backend:   http://localhost:8000"
echo -e "   API Docs:  http://localhost:8000/docs"
echo ""
echo -e "${YELLOW}📝 Compte par défaut: admin / Admin@123${NC}"
echo ""
