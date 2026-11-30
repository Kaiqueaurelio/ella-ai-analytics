import logging
import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from ella_engine.processor import EllaAIProcessor
from ella_engine.schemas import (
    ModelInferenceRequest,
    ModelInferenceResponse,
    VisionAnalysisRequest,
    VisionAnalysisResponse,
)

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Ella Ribeiro AI Engine API",
    description="API Python da Ella Ribeiro. As respostas atuais do processador são demonstrativas.",
    version="0.2.0",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ELLA_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

processor = EllaAIProcessor()


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ella-ai-engine",
        "version": "0.2.0",
    }


@app.post("/v1/chat/completions", response_model=ModelInferenceResponse)
def chat_completion(request: ModelInferenceRequest):
    try:
        return processor.generate_response(request)
    except Exception as error:
        logger.exception("Chat completion failed")
        raise HTTPException(status_code=500, detail="Internal server error") from error


@app.post("/v1/vision/analyze", response_model=VisionAnalysisResponse)
def vision_analyze(request: VisionAnalysisRequest):
    try:
        return processor.analyze_vision(request)
    except Exception as error:
        logger.exception("Vision analysis failed")
        raise HTTPException(status_code=500, detail="Internal server error") from error


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("ella_engine.api:app", host="127.0.0.1", port=8000, reload=True)
