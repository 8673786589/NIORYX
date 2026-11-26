
import csv
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from dataset_intelligence.paysim_adapter import (
    process_paysim,
    validate_paysim_file,
)
import dataset_intelligence.registry as registry


class TestPaySimAdapter(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.base_path = Path(self.temp_dir.name)

        self.source = self.base_path / "source.csv"
        self.output = self.base_path / "output.csv"

        self._write_rows([
            {
                "step": 1,
                "type": "TRANSFER",
                "amount": 1000,
                "nameOrig": "C100",
                "nameDest": "C200",
                "isFraud": 1,
                "isFlaggedFraud": 0,
            },
            {
                "step": 2,
                "type": "CASH_OUT",
                "amount": 500,
                "nameOrig": "C300",
                "nameDest": "C400",
                "isFraud": 0,
                "isFlaggedFraud": 0,
            },
        ])

    def tearDown(self):
        self.temp_dir.cleanup()

    def _write_rows(self, rows):
        with self.source.open(
            "w",
            newline="",
            encoding="utf-8",
        ) as file:

            writer = csv.DictWriter(
                file,
                fieldnames=[
                    "step",
                    "type",
                    "amount",
                    "nameOrig",
                    "nameDest",
                    "isFraud",
                    "isFlaggedFraud",
                ],
            )

            writer.writeheader()
            writer.writerows(rows)

    def test_valid_source_file(self):
        result = validate_paysim_file(self.source)
        self.assertTrue(result)

    def test_missing_source_file(self):
        missing = self.base_path / "missing.csv"

        with self.assertRaises(FileNotFoundError):
            validate_paysim_file(missing)

    def test_process_small_dataset(self):
        result = process_paysim(
            self.source,
            self.output,
            chunk_size=1,
        )

        self.assertTrue(self.output.exists())
        self.assertIsNotNone(result)

    def test_normalized_output(self):
        process_paysim(
            self.source,
            self.output,
            chunk_size=1,
        )

        with self.output.open(
            "r",
            newline="",
            encoding="utf-8",
        ) as file:

            reader = csv.DictReader(file)
            rows = list(reader)
            fieldnames = reader.fieldnames

        self.assertEqual(len(rows), 2)

        expected_columns = [
            "transaction_id",
            "step",
            "transaction_type",
            "amount",
            "source_entity",
            "destination_entity",
            "is_fraud",
            "is_flagged_fraud",
            "source_dataset",
        ]

        for column in expected_columns:
            self.assertIn(column, fieldnames)

    def test_invalid_chunk_size_rejected(self):
        for chunk_size in [0, -1, True]:

            with self.subTest(chunk_size=chunk_size):
                with self.assertRaises(ValueError):
                    process_paysim(
                        self.source,
                        self.output,
                        chunk_size=chunk_size,
                    )

    def test_negative_step_rejected(self):
        rows = [
            {
                "step": -1,
                "type": "TRANSFER",
                "amount": 1000,
                "nameOrig": "C100",
                "nameDest": "C200",
                "isFraud": 1,
                "isFlaggedFraud": 0,
            }
        ]

        self._write_rows(rows)

        with self.assertRaises(ValueError):
            process_paysim(self.source, self.output)

    def test_invalid_fraud_label_rejected(self):
        rows = [
            {
                "step": 1,
                "type": "TRANSFER",
                "amount": 1000,
                "nameOrig": "C100",
                "nameDest": "C200",
                "isFraud": 2,
                "isFlaggedFraud": 0,
            }
        ]

        self._write_rows(rows)

        with self.assertRaises(ValueError):
            process_paysim(self.source, self.output)

    def test_negative_amount_rejected(self):
        rows = [
            {
                "step": 1,
                "type": "TRANSFER",
                "amount": -100,
                "nameOrig": "C100",
                "nameDest": "C200",
                "isFraud": 0,
                "isFlaggedFraud": 0,
            }
        ]

        self._write_rows(rows)

        with self.assertRaises(ValueError):
            process_paysim(self.source, self.output)

    def test_existing_output_preserved_on_failure(self):
        self.output.write_text(
            "previous valid output",
            encoding="utf-8",
        )

        rows = [
            {
                "step": -1,
                "type": "TRANSFER",
                "amount": 1000,
                "nameOrig": "C100",
                "nameDest": "C200",
                "isFraud": 1,
                "isFlaggedFraud": 0,
            }
        ]

        self._write_rows(rows)

        with self.assertRaises(ValueError):
            process_paysim(self.source, self.output)

        self.assertEqual(
            self.output.read_text(encoding="utf-8"),
            "previous valid output",
        )

    def test_malformed_csv_row_rejected(self):
        self.source.write_text(
            "step,type,amount,nameOrig,nameDest,isFraud,isFlaggedFraud\n"
            "1,TRANSFER,1000,C100,C200,1,0\n"
            "2,CASH_OUT,500,C300,C400,0,0,EXTRA\n",
            encoding="utf-8",
        )

        with self.assertRaises(ValueError):
            process_paysim(
                self.source,
                self.output,
                chunk_size=1,
            )

    def test_empty_source_file_rejected(self):
        self.source.write_text("", encoding="utf-8")

        with self.assertRaises(ValueError):
            validate_paysim_file(self.source)


class TestDatasetRegistry(unittest.TestCase):

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.registry_path = (
            Path(self.temp_dir.name) / "registry.json"
        )

        self.registry_patch = patch.object(
            registry,
            "REGISTRY_PATH",
            self.registry_path,
        )

        self.registry_patch.start()

    def tearDown(self):
        self.registry_patch.stop()
        self.temp_dir.cleanup()

    def test_registry_empty(self):
        dataset = registry.get_dataset("unknown_dataset")
        self.assertIsNone(dataset)

    def test_unknown_dataset(self):
        dataset = registry.get_dataset("nonexistent_dataset")
        self.assertIsNone(dataset)

    def test_upsert_dataset(self):
        dataset = {
            "dataset_id": "test_dataset",
            "name": "Test Dataset",
            "status": "ready",
        }

        result = registry.upsert_dataset(dataset)
        self.assertIsNotNone(result)

    def test_write_and_read_registry(self):
        dataset = {
            "dataset_id": "test_registry_dataset",
            "name": "Registry Test",
            "status": "ready",
        }

        registry.upsert_dataset(dataset)

        result = registry.get_dataset(
            "test_registry_dataset"
        )

        self.assertIsNotNone(result)
        self.assertEqual(
            result["dataset_id"],
            "test_registry_dataset",
        )


if __name__ == "__main__":
    unittest.main()
