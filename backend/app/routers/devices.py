from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from ..database.database import get_db
from ..models.models import Device, Log, MonitoringRecord
from ..schemas.schemas import DeviceCreate, DeviceUpdate, DeviceResponse
from ..utils.auth import get_current_active_user
from ..models.models import User
from ..services.monitoring import get_ip_info, check_device

router = APIRouter(prefix="/api/devices", tags=["Équipements"])


@router.get("/", response_model=List[DeviceResponse])
def list_devices(
    search: Optional[str] = Query(None),
    device_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Lister tous les équipements avec filtres optionnels."""
    query = db.query(Device).filter(Device.is_active == True)
    if search:
        query = query.filter(
            (Device.name.ilike(f"%{search}%")) |
            (Device.ip_address.ilike(f"%{search}%")) |
            (Device.location.ilike(f"%{search}%"))
        )
    if device_type:
        query = query.filter(Device.device_type == device_type)
    if status:
        query = query.filter(Device.status == status)

    return query.offset(skip).limit(limit).all()


@router.post("/", response_model=DeviceResponse, status_code=201)
def create_device(
    device_data: DeviceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Ajouter un nouvel équipement réseau."""
    existing = db.query(Device).filter(Device.ip_address == device_data.ip_address).first()
    if existing:
        raise HTTPException(status_code=400, detail="Une adresse IP identique existe déjà")

    device = Device(**device_data.model_dump())
    db.add(device)
    db.commit()
    db.refresh(device)

    # Récupérer les infos IP en arrière-plan
    try:
        ip_info = get_ip_info(device_data.ip_address)
        if ip_info:
            device.country = ip_info.get("country")
            device.city = ip_info.get("city")
            device.isp = ip_info.get("isp")
            device.org = ip_info.get("org")
            device.latitude = ip_info.get("latitude")
            device.longitude = ip_info.get("longitude")
            db.commit()
            db.refresh(device)
    except Exception:
        pass

    # Log
    log = Log(
        user_id=current_user.id,
        action="CREATE_DEVICE",
        description=f"Équipement créé: {device.name} ({device.ip_address})",
        resource_type="device",
        resource_id=device.id
    )
    db.add(log)
    db.commit()

    return device


@router.get("/{device_id}", response_model=DeviceResponse)
def get_device(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Obtenir les détails d'un équipement."""
    device = db.query(Device).filter(Device.id == device_id, Device.is_active == True).first()
    if not device:
        raise HTTPException(status_code=404, detail="Équipement introuvable")
    return device


@router.put("/{device_id}", response_model=DeviceResponse)
def update_device(
    device_id: int,
    device_data: DeviceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Modifier un équipement."""
    device = db.query(Device).filter(Device.id == device_id, Device.is_active == True).first()
    if not device:
        raise HTTPException(status_code=404, detail="Équipement introuvable")

    update_data = device_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(device, field, value)
    device.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(device)

    # Si l'IP a changé, mettre à jour les infos
    if "ip_address" in update_data:
        try:
            ip_info = get_ip_info(device.ip_address)
            if ip_info:
                device.country = ip_info.get("country")
                device.city = ip_info.get("city")
                device.isp = ip_info.get("isp")
                device.latitude = ip_info.get("latitude")
                device.longitude = ip_info.get("longitude")
                db.commit()
        except Exception:
            pass

    log = Log(
        user_id=current_user.id,
        action="UPDATE_DEVICE",
        description=f"Équipement modifié: {device.name}",
        resource_type="device",
        resource_id=device.id
    )
    db.add(log)
    db.commit()
    db.refresh(device)
    return device


@router.delete("/{device_id}", status_code=204)
def delete_device(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Supprimer un équipement (soft delete)."""
    device = db.query(Device).filter(Device.id == device_id, Device.is_active == True).first()
    if not device:
        raise HTTPException(status_code=404, detail="Équipement introuvable")

    device.is_active = False
    device.updated_at = datetime.utcnow()

    log = Log(
        user_id=current_user.id,
        action="DELETE_DEVICE",
        description=f"Équipement supprimé: {device.name} ({device.ip_address})",
        resource_type="device",
        resource_id=device.id
    )
    db.add(log)
    db.commit()


@router.post("/{device_id}/ping")
def ping_device_endpoint(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Pinger un équipement spécifique."""
    device = db.query(Device).filter(Device.id == device_id, Device.is_active == True).first()
    if not device:
        raise HTTPException(status_code=404, detail="Équipement introuvable")

    record = check_device(db, device)
    log = Log(
        user_id=current_user.id,
        action="PING_DEVICE",
        description=f"Ping: {device.name} → {record.status}",
        resource_type="device",
        resource_id=device.id
    )
    db.add(log)
    db.commit()

    return {
        "device_id": device_id,
        "device_name": device.name,
        "ip_address": device.ip_address,
        "status": record.status,
        "response_time": record.response_time,
        "checked_at": record.checked_at
    }


@router.get("/{device_id}/history")
def get_device_history(
    device_id: int,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Historique de monitoring d'un équipement."""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Équipement introuvable")

    records = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.device_id == device_id)
        .order_by(MonitoringRecord.checked_at.desc())
        .limit(limit)
        .all()
    )
    return records


@router.get("/{device_id}/ip-info")
def refresh_ip_info(
    device_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Rafraîchir les informations IP d'un équipement."""
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Équipement introuvable")

    ip_info = get_ip_info(device.ip_address)
    if ip_info:
        device.country = ip_info.get("country")
        device.city = ip_info.get("city")
        device.isp = ip_info.get("isp")
        device.org = ip_info.get("org")
        device.latitude = ip_info.get("latitude")
        device.longitude = ip_info.get("longitude")
        db.commit()
        db.refresh(device)

    return ip_info or {"message": "Aucune information disponible (IP privée ou API inaccessible)"}
