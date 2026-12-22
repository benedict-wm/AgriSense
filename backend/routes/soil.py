from fastapi import APIRouter, File, UploadFile, HTTPException
from backend.services.soil_parser import parse_soil_document

router = APIRouter(prefix="/api/soil", tags=["soil"])


@router.post("/parse")
async def parse_soil_upload(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10 MB).")
    return parse_soil_document(file.filename, content)
