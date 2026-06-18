from pydantic import BaseModel, EmailStr, validator, field_validator
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ─── Enums ───────────────────────────────────────────────────────────────────
class DeviceType(str, Enum):
    ROUTER = "router"
    SWITCH = "switch"
    FIREWALL = "firewall"
    SERVER = "server"
    ACCESS_POINT = "access_point"
    OTHER = "other"


class DeviceStatus(str, Enum):
    UP = "up"
    DOWN = "down"
    UNKNOWN = "unknown"


# ─── User Schemas ─────────────────────────────────────────────────────────────
class UserBase(BaseModel):
    username: str
    email: str


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Auth Schemas ─────────────────────────────────────────────────────────────
class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class TokenData(BaseModel):
    username: Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


# ─── Device Schemas ───────────────────────────────────────────────────────────
class DeviceBase(BaseModel):
    name: str
    ip_address: str
    device_type: Optional[DeviceType] = DeviceType.OTHER
    location: Optional[str] = None
    description: Optional[str] = None


class DeviceCreate(DeviceBase):
    pass


class DeviceUpdate(BaseModel):
    name: Optional[str] = None
    ip_address: Optional[str] = None
    device_type: Optional[DeviceType] = None
    location: Optional[str] = None
    description: Optional[str] = None


class DeviceResponse(DeviceBase):
    id: int
    status: str
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    country: Optional[str] = None
    city: Optional[str] = None
    isp: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    org: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Monitoring Schemas ───────────────────────────────────────────────────────
class MonitoringRecordResponse(BaseModel):
    id: int
    device_id: int
    status: str
    response_time: Optional[float] = None
    checked_at: datetime
    error_message: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Log Schemas ──────────────────────────────────────────────────────────────
class LogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    action: str
    description: Optional[str] = None
    resource_type: Optional[str] = None
    resource_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Dashboard Schemas ────────────────────────────────────────────────────────
class DashboardStats(BaseModel):
    total_devices: int
    devices_up: int
    devices_down: int
    devices_unknown: int
    total_checks_today: int
    uptime_percentage: float
    devices_by_type: dict
    recent_alerts: List[dict]
