from fastapi import APIRouter, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from datetime import datetime, timedelta
from typing import List

from ..database.database import get_db
from ..models.models import Device, MonitoringRecord, DeviceStatus
from ..utils.auth import get_current_active_user
from ..models.models import User
from ..services.monitoring import check_all_devices, check_device

router = APIRouter(prefix="/api/monitoring", tags=["Monitoring"])


@router.post("/check-all")
def trigger_check_all(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Déclencher une vérification de tous les équipements."""
    results = check_all_devices(db)
    return {
        "message": f"Vérification terminée: {len(results)} équipements",
        "results": results
    }


@router.get("/status")
def get_monitoring_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Statut global du monitoring."""
    total = db.query(Device).filter(Device.is_active == True).count()
    up = db.query(Device).filter(Device.is_active == True, Device.status == DeviceStatus.UP).count()
    down = db.query(Device).filter(Device.is_active == True, Device.status == DeviceStatus.DOWN).count()
    unknown = db.query(Device).filter(Device.is_active == True, Device.status == DeviceStatus.UNKNOWN).count()

    uptime_pct = (up / total * 100) if total > 0 else 0

    return {
        "total": total,
        "up": up,
        "down": down,
        "unknown": unknown,
        "uptime_percentage": round(uptime_pct, 2)
    }


@router.get("/history")
def get_monitoring_history(
    hours: int = 24,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Historique global de monitoring."""
    since = datetime.utcnow() - timedelta(hours=hours)
    records = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.checked_at >= since)
        .order_by(MonitoringRecord.checked_at.desc())
        .limit(200)
        .all()
    )
    return records


@router.get("/alerts")
def get_recent_alerts(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Récupérer les alertes récentes (équipements DOWN)."""
    records = (
        db.query(MonitoringRecord, Device)
        .join(Device, MonitoringRecord.device_id == Device.id)
        .filter(MonitoringRecord.status == DeviceStatus.DOWN)
        .order_by(MonitoringRecord.checked_at.desc())
        .limit(limit)
        .all()
    )
    alerts = []
    for record, device in records:
        alerts.append({
            "device_id": device.id,
            "device_name": device.name,
            "ip_address": device.ip_address,
            "status": record.status,
            "checked_at": record.checked_at,
            "error_message": record.error_message
        })
    return alerts
