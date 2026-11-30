import unittest
from ella_engine.schemas import ChatMessage, ModelInferenceRequest, VisionAnalysisRequest
from ella_engine.processor import EllaAIProcessor


class TestEllaEngine(unittest.TestCase):
    def setUp(self):
        self.processor = EllaAIProcessor()

    def test_persona_injection(self):
        messages = [ChatMessage(role="user", content="Quem é você?")]
        context = self.processor.prepare_context(messages)
        self.assertEqual(len(context), 2)
        self.assertEqual(context[0].role, "system")
        self.assertIn("Ella Ribeiro", context[0].content)

    def test_chat_generation(self):
        request = ModelInferenceRequest(
            messages=[ChatMessage(role="user", content="Explique um algoritmo de busca.")]
        )
        response = self.processor.generate_response(request)
        self.assertIsNotNone(response.content)
        self.assertIn("Ella Ribeiro", response.content)
        self.assertGreaterEqual(response.latency_ms, 0)

    def test_vision_pipeline(self):
        request = VisionAnalysisRequest(prompt="Descreva a imagem arquitetural")
        res = self.processor.analyze_vision(request)
        self.assertGreater(res.confidence, 0.9)
        self.assertGreater(len(res.labels), 0)


if __name__ == "__main__":
    unittest.main()
