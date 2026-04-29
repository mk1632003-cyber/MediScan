# ============================================
# MediScan AI — Priority Classification & Text Parsing
# ============================================

import re
from typing import List, Dict


# ── Priority Keywords ───────────────────────
CRITICAL_KEYWORDS = [
    "sos", "emergency", "life saving", "life-saving", "lifesaving",
    "stat", "immediately", "cardiac arrest", "anaphylaxis",
    "insulin", "epinephrine", "adrenaline", "nitroglycerin",
    "morphine", "naloxone", "atropine",
]

HIGH_KEYWORDS = [
    "urgent", "asap", "high priority", "acute",
    "pain", "severe", "infection", "antibiotic",
    "amoxicillin", "azithromycin", "ciprofloxacin",
    "metformin", "atorvastatin", "amlodipine",
    "blood pressure", "diabetes", "hypertension",
]

URGENT_KEYWORDS = [
    "important", "follow up", "follow-up", "monitor",
    "prescription refill", "chronic", "ongoing",
    "omeprazole", "pantoprazole", "ranitidine",
    "ibuprofen", "diclofenac", "paracetamol",
]


def classify_priority(text: str) -> str:
    """Classify prescription priority based on keywords in the text.

    Returns one of: critical, high, urgent, regular
    """
    if not text:
        return "regular"

    lower_text = text.lower()

    # Check Critical
    for keyword in CRITICAL_KEYWORDS:
        if keyword in lower_text:
            return "critical"

    # Check High Priority
    for keyword in HIGH_KEYWORDS:
        if keyword in lower_text:
            return "high"

    # Check Urgent
    for keyword in URGENT_KEYWORDS:
        if keyword in lower_text:
            return "urgent"

    return "regular"


import json

def parse_medicines_from_text(raw_text: str) -> List[Dict[str, str]]:
    """Parse medicine names, dosages, frequency, and duration from OCR text.
    
    If the text is valid JSON (from our updated Gemini prompt), it will parse it directly.
    Otherwise, it falls back to a rule-based parser.
    """
    if not raw_text:
        return []

    # 1. Try parsing as JSON first (new Gemini integration)
    try:
        data = json.loads(raw_text.strip())
        if isinstance(data, dict) and "medicines" in data:
            return data["medicines"]
    except json.JSONDecodeError:
        pass # Fallback to regex parser

    # 2. Fallback rule-based parsing
    medicines = []
    lines = raw_text.strip().split("\n")

    # Common medicine patterns
    medicine_pattern = re.compile(
        r"(?:tab\.?|cap\.?|syp\.?|inj\.?|oint\.?|drops?\.?)?\s*"
        r"([A-Z][a-zA-Z\-]+(?:\s+[A-Z][a-zA-Z\-]+)*)"
        r"[\s,\-]*"
        r"(\d+\s*(?:mg|mcg|ml|g|iu|units?|%)?)"
        r"[\s,\-]*"
        r"([\w\s\-/]*?(?:daily|twice|thrice|times|sos|bd|tds|od|qid|bid|tid|prn|stat|1-0-1|1-1-1|0-0-1|1-0-0|0-1-0))?"
        r"[\s,\-]*"
        r"(?:(?:for|x|×)\s*)?(\d+\s*(?:days?|weeks?|months?))?",
        re.IGNORECASE,
    )

    for line in lines:
        line = line.strip()
        if not line or len(line) < 3:
            continue

        match = medicine_pattern.search(line)
        if match:
            name = match.group(1).strip() if match.group(1) else ""
            dosage = match.group(2).strip() if match.group(2) else ""
            frequency = match.group(3).strip() if match.group(3) else ""
            duration = match.group(4).strip() if match.group(4) else ""

            if name and len(name) > 2:
                medicines.append({
                    "medicine_name": name,
                    "dosage": dosage or "As prescribed",
                    "frequency": frequency or "As directed",
                    "duration": duration or "As needed",
                })
        else:
            clean_line = re.sub(r"^\d+[\.\)\s]+", "", line).strip()
            if clean_line and len(clean_line) > 3 and clean_line[0].isalpha():
                medicines.append({
                    "medicine_name": clean_line,
                    "dosage": "As prescribed",
                    "frequency": "As directed",
                    "duration": "As needed",
                })

    return medicines
