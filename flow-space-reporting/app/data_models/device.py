from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import Boolean, Integer, String, DateTime, JSON, ForeignKey, true
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.data_models.base import Base, TimestampMixin

if TYPE_CHECKING:
    from app.data_models.user_device_link import UserDeviceLink
    from app.data_models.flow import Flow
    from app.data_models.device_type import DeviceType
    from app.data_models.object_location import ObjectLocation
    from app.data_models.device_state import DeviceState
    from app.data_models.emergency_state import EmergencyState
    from app.data_models.emergency import Emergency
    from app.data_models.report import Report

class Device(Base, TimestampMixin):
    __tablename__ = "device"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    code: Mapped[str] = mapped_column(String(32), nullable=False, unique=True)
    name: Mapped[str | None] = mapped_column(String(32))
    description: Mapped[str | None] = mapped_column(String(32))
    is_enabled: Mapped[bool] = mapped_column(Boolean, name="isEnabled", nullable=False, server_default=true())
    device_type_id: Mapped[int | None] = mapped_column(
        ForeignKey("device_type.id"), name="deviceTypeId"
    )
    flow_id: Mapped[int | None] = mapped_column(ForeignKey("flow.id"), name="flowId")
    object_location_id: Mapped[int | None] = mapped_column(
        ForeignKey("object_location.id"), name="objectLocationId"
    )
    settings: Mapped[dict | None] = mapped_column(JSON)
    # position in device lists, ascending; devices without one come after the ordered ones
    order: Mapped[int | None] = mapped_column(Integer)
    update_state_interval: Mapped[int | None] = mapped_column(
        Integer, name="updateStateInterval"
    )
    last_state_update: Mapped[datetime | None] = mapped_column(
        DateTime, name="lastStateUpdate"
    )

    flow: Mapped[Optional["Flow"]] = relationship(back_populates="devices")
    device_type: Mapped[Optional["DeviceType"]] = relationship(back_populates="devices")
    object_location: Mapped[Optional["ObjectLocation"]] = relationship(
        back_populates="devices"
    )
    states: Mapped[list["DeviceState"]] = relationship(back_populates="device")
    emergency_states: Mapped[list["EmergencyState"]] = relationship(
        back_populates="device"
    )
    user_device_links: Mapped[list["UserDeviceLink"]] = relationship(
        back_populates="device"
    )
    emergencies: Mapped[Optional["Emergency"]] = relationship(back_populates="device")

    reports: Mapped[list["Report"]] = relationship(back_populates="device")
