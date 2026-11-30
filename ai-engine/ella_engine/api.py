from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ella_engine.schemas import (
    ModelInferenceRequest,
    ModelInferenceResponse,
    VisionAnalysisRequest,
    VisionAnalysisResponse,
)
from ella_engine.processor import EllaAIProcessor

app = FastAPI(
    title="Ella Ribeiro AI Engine API",
    description="Microserviço em Python para inferência de linguagem natural e visão computacional da Ella",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

processor = EllaAIProcessor()


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ella-ai-engine",
        "creator": "Kaique Aurélio",
        "version": "0.2.0",
    }


@app.post("/v1/chat/completions", response_model=ModelInferenceResponse)
async def chat_completion(request: ModelInferenceRequest):
    try:
        return await processor.generate_response(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/v1/vision/analyze", response_model=VisionAnalysisResponse)
async def vision_analyze(request: VisionAnalysisRequest):
    try:
        return await processor.analyze_vision(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("ella_engine.api:app", host="0.0.0.0", port=8000, reload=True)
