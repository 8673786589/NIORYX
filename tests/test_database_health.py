
import unittest
from unittest.mock import patch

from sqlalchemy.exc import SQLAlchemyError

from database.health import check_database_health


class TestDatabaseHealth(unittest.TestCase):

    @patch("database.health.engine")
    def test_database_connection_is_healthy(self, mock_engine):
        mock_engine.dialect.name = "postgresql"

        mock_connection = mock_engine.connect.return_value.__enter__.return_value

        result = check_database_health()

        mock_engine.connect.assert_called_once()
        mock_connection.execute.assert_called_once()

        self.assertEqual(result["status"], "healthy")
        self.assertEqual(result["database"], "postgresql")
        self.assertEqual(result["connection"], "connected")
        self.assertIsInstance(result["response_time_ms"], float)

    @patch("database.health.engine")
    def test_database_connection_failure(self, mock_engine):
        mock_engine.dialect.name = "postgresql"

        mock_engine.connect.side_effect = SQLAlchemyError(
            "Simulated database connection failure"
        )

        result = check_database_health()

        self.assertEqual(result["status"], "unhealthy")
        self.assertEqual(result["database"], "postgresql")
        self.assertEqual(result["connection"], "disconnected")
        self.assertIsNone(result["response_time_ms"])


if __name__ == "__main__":
    unittest.main()
