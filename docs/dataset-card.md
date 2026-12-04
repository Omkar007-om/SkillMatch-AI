# SkillMatch AI — Dataset Card & Data Management

## 1. Dataset Summary

SkillMatch AI is designed to train on real-world resume corpora while providing an included synthetic benchmark dataset for offline verification, continuous integration, and rapid testing.

---

## 2. Supported Real-World Datasets

### 2.1 Kaggle Resume Dataset (Snehan Bhawal)
- **Source**: [Kaggle Snehan Bhawal Resume Dataset](https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset)
- **Format**: CSV (`Resume.csv`), ~2,484 records across 24 career domains.
- **Fields**:
  - `ID`: Unique identifier integer.
  - `Resume_str`: Raw plain-text resume content.
  - `Resume_html`: HTML markup version of resume content.
  - `Category`: Domain label (e.g. `INFORMATION-TECHNOLOGY`, `ENGINEERING`, `FINANCE`).

### 2.2 European Skills, Competences, Qualifications and Occupations (ESCO)
- **Source**: [European Commission ESCO Portal](https://esco.ec.europa.eu/en/use-esco/download)
- **Usage**: Used to ground our 50+ technical skill canonical names and alias mappings.

---

## 3. Bundled Synthetic Sample Dataset

- **File**: `data/sample/sample_resumes.csv`
- **Designation**: Strictly synthetic (`is_synthetic=true`), created for unit testing and CI smoke runs.
- **Record Count**: 30 records
- **Classes (6 Balanced Categories, 5 records each)**:
  - `Software Developer`
  - `Data Science`
  - `DevOps Engineer`
  - `Machine Learning`
  - `Web Developer`
  - `Database Administrator`
- **Text Length Statistics**:
  - Mean character count: 228.6 characters
  - Minimum: 158 characters
  - Maximum: 320 characters
  - Duplicate count: 0 (verified by `inspect_dataset.py`)

---

## 4. Acquisition & Manual Ingestion Workflow

To train on the real Kaggle corpus:

1. Download `Resume.csv` from Kaggle:
   ```bash
   kaggle datasets download -d snehaanbhawal/resume-dataset
   unzip resume-dataset.zip -d ml-service/data/raw/
   ```
2. Verify the raw dataset quality:
   ```bash
   python ml-service/scripts/inspect_dataset.py --file ml-service/data/raw/Resume.csv
   ```
3. Train the model pipeline on the downloaded file:
   ```bash
   python ml-service/scripts/train_classifier.py --data ml-service/data/raw/Resume.csv
   ```

---

## 5. Privacy, Ethics & Licensing

- **No Committed PII**: Real candidate resumes, phone numbers, email addresses, and residential addresses are excluded from version control via `.gitignore`.
- **License Compliance**: The sample synthetic dataset is released under the permissive MIT license alongside the platform source code.
