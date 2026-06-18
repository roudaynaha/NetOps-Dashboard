from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta

from ..database.database import get_db
from ..models.models import Device, MonitoringRecord, Log, DeviceStatus
from ..schemas.schemas import DashboardStats
from ..utils.auth import get_current_active_user
from ..models.models import User

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Statistiques globales pour le tableau de bord."""
    total = db.query(Device).filter(Device.is_active == True).count()
    up = db.query(Device).filter(Device.is_active == True, Device.status == DeviceStatus.UP).count()
    down = db.query(Device).filter(Device.is_active == True, Device.status == DeviceStatus.DOWN).count()
    unknown = db.query(Device).filter(Device.is_active == True, Device.status == DeviceStatus.UNKNOWN).count()

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    checks_today = db.query(MonitoringRecord).filter(MonitoringRecord.checked_at >= today_start).count()

    uptime_pct = (up / total * 100) if total > 0 else 0

    # Répartition par type
    type_counts = db.query(Device.device_type, func.count(Device.id)).filter(
        Device.is_active == True
    ).group_by(Device.device_type).all()
    devices_by_type = {t: c for t, c in type_counts}

    # Alertes récentes
    recent_records = (
        db.query(MonitoringRecord, Device)
        .join(Device, MonitoringRecord.device_id == Device.id)
        .filter(MonitoringRecord.status == DeviceStatus.DOWN)
        .order_by(MonitoringRecord.checked_at.desc())
        .limit(5)
        .all()
    )
    recent_alerts = [
        {
            "device_name": dev.name,
            "ip_address": dev.ip_address,
            "checked_at": str(rec.checked_at)
        }
        for rec, dev in recent_records
    ]

    return DashboardStats(
        total_devices=total,
        devices_up=up,
        devices_down=down,
        devices_unknown=unknown,
        total_checks_today=checks_today,
        uptime_percentage=round(uptime_pct, 2),
        devices_by_type=devices_by_type,
        recent_alerts=recent_alerts
    )


@router.get("/logs")
def get_logs(
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Récupérer les journaux d'activité."""
    logs = (
        db.query(Log)
        .order_by(Log.created_at.desc())
        .limit(limit)
        .all()
    )
    return logs


@router.get("/monitoring-chart")
def get_monitoring_chart_data(
    hours: int = 24,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Données pour les graphiques de monitoring."""
    since = datetime.utcnow() - timedelta(hours=hours)
    
    # UP vs DOWN par heure
    records = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.checked_at >= since)
        .order_by(MonitoringRecord.checked_at.asc())
        .all()
    )

    # Grouper par heure
    hourly = {}
    for r in records:
        hour_key = r.checked_at.strftime("%Y-%m-%d %H:00")
        if hour_key not in hourly:
            hourly[hour_key] = {"up": 0, "down": 0, "unknown": 0}
        hourly[hour_key][r.status] = hourly[hour_key].get(r.status, 0) + 1

    return {
        "labels": list(hourly.keys()),
        "up_series": [v["up"] for v in hourly.values()],
        "down_series": [v["down"] for v in hourly.values()],
    }
