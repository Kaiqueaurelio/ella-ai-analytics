import unittest

from ella_engine.processor import EllaAIProcessor
from ella_engine.schemas import ChatMessage, ModelInferenceRequest, VisionAnalysisRequest


class TestEllaEngine(unittest.TestCase):
    def setUp(self):
        self.processor = EllaAIProcessor()

    def test_persona_injection(self):
        messages = [ChatMessage(role="user", content="Quem é você?")]
        context = self.processor.prepare_context(messages)
        self.assertEqual(len(context), 2)
        self.assertEqual(context[0].role, "system")
        self.assertIn("Ella Ribeiro", context[0].content)

    def test_chat_generation_identifies_demo_mode(self):
        request = ModelInferenceRequest(
            messages=[ChatMessage(role="user", content="Explique um algoritmo de busca.")]
        )
        response = self.processor.generate_response(request)
        self.assertIn("Ella Ribeiro", response.content)
        self.assertIn("modo demonstrativo", response.content)
        self.assertEqual(response.model, "demo-placeholder")
        self.assertGreaterEqual(response.latency_ms, 0)

    def test_vision_pipeline_reports_unimplemented_integration(self):
        request = VisionAnalysisRequest(prompt="Descreva a imagem arquitetural")
        response = self.processor.analyze_vision(request)
        self.assertEqual(response.confidence, 0.0)
        self.assertEqual(response.labels, ["not-implemented"])
        self.assertIn("ainda não está conectado", response.description)


if __name__ == "__main__":
    unittest.main()
