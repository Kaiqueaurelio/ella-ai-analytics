"""
Schemas de dados leves para a Ella AI Engine.
Utiliza dataclasses nativas do Python para zero overhead e suporte nativo sem dependências externas obrigatórias.
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import List, Optional, Dict, Any


class MessageRole(str, Enum):
    SYSTEM = "system"
    USER = "user"
    ASSISTANT = "assistant"


@dataclass
class ChatMessage:
    role: str
    content: str
    metadata: Optional[Dict[str, Any]] = None


@dataclass
class VisionAnalysisRequest:
    prompt: str = "Analise detalhadamente esta imagem e extraia os elementos principais."
    image_base64: Optional[str] = None
    image_url: Optional[str] = None


@dataclass
class VisionAnalysisResponse:
    description: str
    labels: List[str] = field(default_factory=list)
    confidence: float = 1.0


@dataclass
class ModelInferenceRequest:
    messages: List[ChatMessage]
    temperature: float = 0.7
    max_tokens: int = 1024
    stream: bool = False


@dataclass
class ModelInferenceResponse:
    content: str
    model: str
    total_tokens: Optional[int] = None
    latency_ms: float = 0.0
