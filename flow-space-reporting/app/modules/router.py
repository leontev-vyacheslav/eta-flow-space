from fastapi import APIRouter
from app.modules.common.controller import router as common_router
from app.modules.devices.irvis.controller import router as device_irvis_router
from app.modules.devices.mercury230.controller import router as device_mercury230_router
from app.modules.devices.vzljot026.controller import router as device_vzljot026_router
from app.modules.devices.vkt7.controller import router as device_vkt7_router
from app.modules.devices.ek270.controller import router as device_ek270_router

router = APIRouter()
router.include_router(device_irvis_router)
router.include_router(device_vzljot026_router)
router.include_router(device_vkt7_router)
router.include_router(device_ek270_router)
router.include_router(device_mercury230_router)
router.include_router(common_router)
