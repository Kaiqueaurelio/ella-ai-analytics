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
    """Processador demonstrativo enquanto os provedores de IA são integrados."""

    def __init__(self, default_model: str = "demo-placeholder"):
        self.default_model = default_model
        self.system_prompt = (
            "Você é a Ella Ribeiro, uma assistente criada por Kaique Aurélio "
            "na Decode Analytics, com foco em engenharia de software, "
            "ciência da computação e tecnologia."
        )

    def prepare_context(self, messages: List[ChatMessage]) -> List[ChatMessage]:
        """Inclui a persona padrão quando a conversa ainda não tem mensagem de sistema."""
        if not messages or messages[0].role != "system":
            return [ChatMessage(role="system", content=self.system_prompt), *messages]
        return messages

    def generate_response(self, request: ModelInferenceRequest) -> ModelInferenceResponse:
        """Retorna uma resposta explícita de demonstração; não chama um modelo externo."""
        start_time = time.perf_counter()
        self.prepare_context(request.messages)

        response_text = (
            "Olá, eu sou a Ella Ribeiro. Este motor Python está em modo demonstrativo "
            "e ainda não está conectado a um modelo de linguagem."
        )

        return ModelInferenceResponse(
            content=response_text,
            model=self.default_model,
            total_tokens=len(response_text.split()),
            latency_ms=round((time.perf_counter() - start_time) * 1000, 2),
        )

    def analyze_vision(self, request: VisionAnalysisRequest) -> VisionAnalysisResponse:
        """Informa que a integração de visão ainda não está implementada."""
        del request
        return VisionAnalysisResponse(
            description="Análise visual indisponível: o motor ainda não está conectado a um modelo de visão.",
            labels=["not-implemented"],
            confidence=0.0,
        )
