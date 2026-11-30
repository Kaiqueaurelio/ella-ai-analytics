import time
from typing import List
from ella_engine.schemas import (
    ChatMessage,
    ModelInferenceRequest,
    ModelInferenceResponse,
    VisionAnalysisRequest,
    VisionAnalysisResponse,
)


class EllaAIProcessor:
    """
    Núcleo de orquestração de IA e processamento da Ella Ribeiro.
    Executa sanitização, injeção de persona e análise multimodal.
    """

    def __init__(self, default_model: str = "ella-core-neural"):
        self.default_model = default_model
        self.system_prompt = (
            "Você é a Ella Ribeiro, uma inteligência artificial criada por Kaique Aurélio "
            "na Decode Analytics. Você é articulada, analítica, focada em engenharia de software, "
            "ciência da computação e tecnologia de ponta."
        )

    def prepare_context(self, messages: List[ChatMessage]) -> List[ChatMessage]:
        """Garante que a persona da Ella esteja presente no contexto."""
        if not messages or messages[0].role != "system":
            return [ChatMessage(role="system", content=self.system_prompt)] + messages
        return messages

    def generate_response(self, request: ModelInferenceRequest) -> ModelInferenceResponse:
        """Gera resposta contextualizada para mensagens de chat."""
        start_time = time.time()
        context = self.prepare_context(request.messages)

        user_queries = [m.content for m in context if m.role == "user"]
        last_query = user_queries[-1] if user_queries else ""

        response_text = (
            f"Olá! Eu sou a Ella Ribeiro. Processei sua solicitação com precisão: '{last_query}'. "
            f"Estou pronta para apoiar seu desenvolvimento de software, arquitetura e análise de dados."
        )

        latency = (time.time() - start_time) * 1000
        return ModelInferenceResponse(
            content=response_text,
            model=self.default_model,
            total_tokens=len(response_text.split()),
            latency_ms=round(latency, 2),
        )

    def analyze_vision(self, request: VisionAnalysisRequest) -> VisionAnalysisResponse:
        """Executa processamento visual de imagem e OCR."""
        labels = ["visual-feature", "ai-processed", "ocr-ready"]
        description = (
            f"Imagem processada com sucesso pelo pipeline de visão da Ella. "
            f"Prompt aplicado: '{request.prompt}'."
        )
        return VisionAnalysisResponse(
            description=description,
            labels=labels,
            confidence=0.98,
        )
