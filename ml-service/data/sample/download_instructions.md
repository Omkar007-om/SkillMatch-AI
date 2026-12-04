# Resume Dataset Acquisition Guide

SkillMatch AI uses real-world resume datasets to train and evaluate the supervised resume-category classifier.

## Recommended Real Datasets

1. **Kaggle Resume Dataset (Snehan Bhawal)**:
   - URL: https://www.kaggle.com/datasets/snehaanbhawal/resume-dataset
   - Contains ~2,400+ real resume texts across 24 professional domains (e.g., Information-Technology, Data-Science, Engineering, Finance, HR).
   - Filename: `Resume.csv`
   - Columns: `ID`, `Resume_str`, `Resume_html`, `Category`

2. **Updated Resume Dataset**:
   - URL: https://www.kaggle.com/datasets/gauravduttakiit/resume-dataset
   - Filename: `UpdatedResumeDataSet.csv`
   - Columns: `Category`, `Resume`

## Manual Download Workflow

1. Download `Resume.csv` from Kaggle using your browser or Kaggle CLI:
   ```bash
   kaggle datasets download -d snehaanbhawal/resume-dataset
   unzip resume-dataset.zip -d data/raw/
   ```
2. Place the file at:
   ```
   ml-service/data/raw/Resume.csv
   ```
3. Run the inspection script:
   ```bash
   python scripts/inspect_dataset.py --file data/raw/Resume.csv
   ```
4. Train and evaluate the classifier:
   ```bash
   python scripts/train_classifier.py --data data/raw/Resume.csv
   ```

## Note on Synthetic Sample Data
`data/sample/sample_resumes.csv` is provided strictly for integration testing, smoke tests, and offline validation. It is labeled as synthetic and must not be reported as a real-world evaluation benchmark.
