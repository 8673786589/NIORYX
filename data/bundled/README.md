# Bundled dataset samples

Small copies of the built-in research datasets, committed so the hosted site
works without the full files (about 690 MB, kept out of git). Rebuild them with
`python scripts/build_bundled_data.py`.

| File | What it is |
|---|---|
| `<id>_sample.csv` | First 1,000 rows of the dataset, unchanged |
| `<id>_meta.json` | Row count of the full dataset |
| `paysim_summary.json` | Totals computed from all 6,362,620 PaySim rows |

## Sources and credit

These datasets belong to their authors. Check each licence on its Kaggle page
before reusing the data.

- **PaySim**: E. A. Lopez-Rojas, A. Elmir, S. Axelsson, *PaySim: A financial
  mobile money simulator for fraud detection* (2016). Kaggle: `ealaxi/paysim1`.
- **BankSim**: E. A. Lopez-Rojas, S. Axelsson, *BankSim: A bank payment
  simulation for fraud detection research* (2014). Kaggle: `ealaxi/banksim1`.
- **Credit Card Fraud Detection**: Machine Learning Group, Université Libre de
  Bruxelles (ULB). Kaggle: `mlg-ulb/creditcardfraud`.
