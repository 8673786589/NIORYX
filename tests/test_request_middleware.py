
import unittest
from uuid import UUID

from fastapi.testclient import TestClient

from main import app


class TestRequestTracingMiddleware(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_successful_request_receives_request_id(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn("X-Request-ID", response.headers)

        request_id = response.headers["X-Request-ID"]

        # Confirm that the request ID is a valid UUID.
        parsed_id = UUID(request_id)
        self.assertEqual(str(parsed_id), request_id)

    def test_each_request_receives_a_unique_id(self):
        first_response = self.client.get("/")
        second_response = self.client.get("/")

        first_id = first_response.headers.get("X-Request-ID")
        second_id = second_response.headers.get("X-Request-ID")

        self.assertIsNotNone(first_id)
        self.assertIsNotNone(second_id)
        self.assertNotEqual(first_id, second_id)

    def test_validation_error_receives_request_id(self):
        response = self.client.get("/transactions?page=0")

        self.assertEqual(response.status_code, 422)
        self.assertIn("X-Request-ID", response.headers)

    def test_not_found_response_receives_request_id(self):
        response = self.client.get("/route-that-does-not-exist")

        self.assertEqual(response.status_code, 404)
        self.assertIn("X-Request-ID", response.headers)


if __name__ == "__main__":
    unittest.main()
