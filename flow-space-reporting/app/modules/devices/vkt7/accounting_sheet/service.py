from pathlib import Path
from typing import Annotated

from fastapi.params import Depends

from app.modules.devices.vkt7.accounting_sheet.repository import AccountingSheetRepository
from app.services.accounting_sheet_base_service import AccountingSheetReportBaseService


class AccountingSheetReportService(AccountingSheetReportBaseService):
    def __init__(self, repository: Annotated[AccountingSheetRepository, Depends(AccountingSheetRepository)]):
        # Both meters expose the same heat/mass/volume columns and units.
        # Share the existing layout so fixes remain consistent across reports.
        templates_dir = Path(__file__).parents[4] / "templates/devices/vzljot026"
        super().__init__(repository, templates_dir=templates_dir)
