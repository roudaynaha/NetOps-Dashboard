import subprocess
import platform
import time
import httpx
from sqlalchemy.orm import Session
from datetime import datetime
from ..models.models import Device, MonitoringRecord, DeviceStatus
from ..config import settings


def ping_device(ip_address: str) -> dict:
    """Ping un équipement et retourne le statut et le temps de réponse."""
    param = "-n" if platform.system().lower() == "windows" else "-c"
    timeout_param = "-w" if platform.system().lower() == "windows" else "-W"
    
    start_time = time.time()
    try:
        result = subprocess.run(
            ["ping", param, "2", timeout_param, "2000" if platform.system().lower() == "windows" else "2", ip_address],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=10
        )
        end_time = time.time()
        response_time = (end_time - start_time) * 1000  # en ms
        
        if result.returncode == 0:
            return {
                "status": DeviceStatus.UP,
                "response_time": round(response_time, 2),
                "error_message": None
            }
        else:
            return {
                "status": DeviceStatus.DOWN,
                "response_time": None,
                "error_message": "Hôte inaccessible"
            }
    except subprocess.TimeoutExpired:
        return {
            "status": DeviceStatus.DOWN,
            "response_time": None,
            "error_message": "Timeout dépassé"
        }
    except Exception as e:
        return {
            "status": DeviceStatus.DOWN,
            "response_time": None,
            "error_message": str(e)
        }


def get_ip_info(ip_address: str) -> dict:
    """Récupère les informations géographiques d'une adresse IP via ip-api.com."""
    try:
        with httpx.Client(timeout=10) as client:
            response = client.get(f"{settings.IP_API_URL}/{ip_address}?lang=fr")
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "success":
                    return {
                        "country": data.get("country"),
                        "city": data.get("city"),
                        "isp": data.get("isp"),
                        "org": data.get("org"),
                        "latitude": data.get("lat"),
                        "longitude": data.get("lon"),
                        "timezone": data.get("timezone"),
                        "region": data.get("regionName"),
                    }
    except Exception as e:
        print(f"Erreur récupération info IP: {e}")
    return {}


def check_device(db: Session, device: Device) -> MonitoringRecord:
    """Vérifie un équipement et enregistre le résultat."""
    ping_result = ping_device(device.ip_address)
    
    # Créer un enregistrement de monitoring
    record = MonitoringRecord(
        device_id=device.id,
        status=ping_result["status"],
        response_time=ping_result["response_time"],
        error_message=ping_result["error_message"],
        checked_at=datetime.utcnow()
    )
    db.add(record)
    
    # Mettre à jour le statut de l'équipement
    device.status = ping_result["status"]
    device.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(record)
    return record


def check_all_devices(db: Session):
    """Vérifie tous les équipements actifs."""
    devices = db.query(Device).filter(Device.is_active == True).all()
    results = []
    for device in devices:
        record = check_device(db, device)
        results.append({
            "device_id": device.id,
            "device_name": device.name,
            "status": record.status,
            "response_time": record.response_time
        })
    return results
