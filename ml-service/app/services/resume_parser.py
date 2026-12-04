"""
resume_parser.py
PDF and Text Resume Extraction using PyMuPDF (fitz) with graceful degradation.
"""

import io
import re
from typing import Dict, Any, Optional
import fitz  # PyMuPDF


class ResumeParser:
    def __init__(self, max_length_chars: int = 50000):
        self.max_length_chars = max_length_chars

    def extract_text_from_pdf_bytes(self, pdf_bytes: bytes, filename: str = "resume.pdf") -> Dict[str, Any]:
        """
        Extracts plain text and page metadata from PDF file bytes.
        Handles scanned/image-only PDFs and corrupted files gracefully.
        """
        warnings = []
        page_count = 0
        extracted_pages = []

        try:
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            page_count = len(doc)

            if page_count == 0:
                return {
                    "text": "",
                    "page_count": 0,
                    "warnings": ["The uploaded PDF file contains 0 pages."],
                    "is_scanned_or_empty": True
                }

            for page_num in range(page_count):
                page = doc[page_num]
                page_text = page.get_text("text") or ""
                extracted_pages.append(page_text)

            doc.close()
        except Exception as e:
            return {
                "text": "",
                "page_count": 0,
                "warnings": [f"Failed to read PDF document: {str(e)}"],
                "is_scanned_or_empty": True
            }

        full_raw_text = "\n".join(extracted_pages)
        # Normalize whitespace
        clean_text = re.sub(r"\r\n", "\n", full_raw_text)
        clean_text = re.sub(r"[ \t]+", " ", clean_text)
        clean_text = re.sub(r"\n{3,}", "\n\n", clean_text).strip()

        # Check for scanned or image-only PDF
        is_scanned = False
        if len(clean_text) < 50:
            is_scanned = True
            warnings.append(
                "Extracted text is very short (< 50 characters). The PDF might be a scanned document or an image. OCR may be required for full text extraction."
            )

        if len(clean_text) > self.max_length_chars:
            clean_text = clean_text[:self.max_length_chars]
            warnings.append(f"Resume text exceeded {self.max_length_chars} characters and was truncated.")

        return {
            "text": clean_text,
            "page_count": page_count,
            "character_count": len(clean_text),
            "word_count": len(clean_text.split()),
            "warnings": warnings,
            "is_scanned_or_empty": is_scanned
        }

    def extract_text_from_file_path(self, file_path: str) -> Dict[str, Any]:
        """Read PDF from file path."""
        with open(file_path, "rb") as f:
            pdf_bytes = f.read()
        return self.extract_text_from_pdf_bytes(pdf_bytes, filename=file_path)
