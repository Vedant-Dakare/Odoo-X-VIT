import os
import re
import time
from datetime import datetime

from flask import Flask, jsonify, request
from flask_cors import CORS
import cv2
import easyocr
import numpy as np


app = Flask(__name__)
CORS(
    app,
    resources={
        r"/*": {
            "origins": [
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ]
        }
    },
)


def resolve_gpu_setting():
    # OCR_USE_GPU=auto|true|false
    mode = os.getenv("OCR_USE_GPU", "auto").lower()
    if mode in {"true", "1", "yes"}:
        return True
    if mode in {"false", "0", "no"}:
        return False
    try:
        import torch

        return torch.cuda.is_available()
    except Exception:
        return False


USE_GPU = resolve_gpu_setting()
reader = easyocr.Reader(["en"], gpu=USE_GPU)

NON_VENDOR_KEYWORDS = {
    "invoice",
    "receipt",
    "bill",
    "subtotal",
    "tax",
    "gst",
    "cgst",
    "sgst",
    "total",
    "qty",
    "cash",
    "card",
    "change",
    "thank",
    "date",
    "driver",
    "base fare",
    "tip",
}

TOTAL_TOKEN_PATTERN = re.compile(r"\b(t[o0]t[a4]l|gr[a4]nd\s+t[o0]t[a4]l|[a4]m[o0]unt\s+d[uuv]e|net\s+t[o0]t[a4]l)\b", re.IGNORECASE)


def normalize_numeric_ocr(token):
    if not token:
        return token

    # Strip common currency markers when they appear before numbers.
    token = re.sub(r"(?<!\d)[Ss$₹€£]\s*(?=\d)", "", token)

    # Common OCR substitutions found in receipts.
    swaps = {
        "O": "0",
        "o": "0",
        "I": "1",
        "l": "1",
        "B": "8",
    }
    out = "".join(swaps.get(ch, ch) for ch in token)

    # Fix only in-number S/s confusion (e.g., 9S.50 -> 95.50).
    out = re.sub(r"(?<=\d)[Ss](?=[\d.])", "5", out)
    return out


def preprocess_image_bytes(raw_bytes):
    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    # denoised = cv2.fastNlMeansDenoising(gray, None, 12, 7, 21)
    # scaled = denoised
    processed = cv2.adaptiveThreshold(
        gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 11
    )
    alt = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    return gray, processed, alt


def normalize_amount(value):
    if not value:
        return None
    cleaned = normalize_numeric_ocr(value)
    cleaned = re.sub(r"[^\d.,]", "", cleaned)
    if cleaned.count(",") > 0 and cleaned.count(".") == 0:
        cleaned = cleaned.replace(",", ".")
    cleaned = cleaned.replace(",", "")
    # Prefer decimal money-like values first.
    match = re.search(r"\d+\.\d{1,2}", cleaned)
    if not match:
        match = re.search(r"\d+", cleaned)
    if not match:
        return None
    try:
        return f"{float(match.group()):.2f}"
    except ValueError:
        return None


def sort_ocr_lines(ocr_result):
    raw_rows = []
    for bbox, text, conf in ocr_result:
        if conf < 0.25:
            continue
        clean_text = text.strip()
        if not clean_text:
            continue
        x = min(point[0] for point in bbox)
        y = min(point[1] for point in bbox)
        h = max(point[1] for point in bbox) - min(point[1] for point in bbox)
        raw_rows.append((y, x, h, clean_text, conf))

    if not raw_rows:
        return []

    raw_rows.sort(key=lambda item: (item[0], item[1]))

    # Merge nearby OCR tokens into logical text lines.
    merged_lines = []
    current = [raw_rows[0]]

    for row in raw_rows[1:]:
        prev_y = sum(item[0] for item in current) / len(current)
        prev_h = max(sum(item[2] for item in current) / len(current), 1)
        y_threshold = max(8, prev_h * 0.7)

        if abs(row[0] - prev_y) <= y_threshold:
            current.append(row)
        else:
            current.sort(key=lambda item: item[1])
            line_text = " ".join(item[3] for item in current)
            line_conf = sum(item[4] for item in current) / len(current)
            line_y = min(item[0] for item in current)
            line_x = min(item[1] for item in current)
            merged_lines.append((line_y, line_x, line_text.strip(), line_conf))
            current = [row]

    if current:
        current.sort(key=lambda item: item[1])
        line_text = " ".join(item[3] for item in current)
        line_conf = sum(item[4] for item in current) / len(current)
        line_y = min(item[0] for item in current)
        line_x = min(item[1] for item in current)
        merged_lines.append((line_y, line_x, line_text.strip(), line_conf))

    merged_lines.sort(key=lambda item: (item[0], item[1]))
    return merged_lines


def extract_vendor(rows):
    lines = [row[2] for row in rows]
    top_rows = rows[:8]

    for line in lines[:3]:
        cleaned = line.strip()
        letters = re.sub(r"[^A-Za-z]", "", cleaned)
        if not letters:
            continue
        upper_ratio = sum(c.isupper() for c in letters) / len(letters)
        if upper_ratio > 0.8 and len(cleaned) >= 6 and not re.search(r"\d", cleaned):
            return cleaned

    best_score = -1
    best_vendor = None

    for idx, (_, __, line, conf) in enumerate(top_rows):
        low = line.lower().strip()
        if len(low) < 3:
            continue
        if any(keyword in low for keyword in NON_VENDOR_KEYWORDS):
            continue
        if re.search(r"\d{2,}", low):
            continue
        if any(token in low for token in ["www", "http", "road", "rd", "street", "st", "ave", "phone", "#", "@"]):
            continue

        letters = re.sub(r"[^A-Za-z]", "", line)
        upper_ratio = 0 if not letters else sum(c.isupper() for c in letters) / len(letters)
        score = (3.0 if idx < 3 else 1.0) + upper_ratio + min(len(line) / 20.0, 2.0) + conf

        if score > best_score:
            best_score = score
            best_vendor = line.strip()

    return best_vendor or (lines[0].strip() if lines else "Unknown Vendor")


def extract_total_amount(lines, rows):
    if not lines:
        return None

    # First, attempt coordinate-aware extraction around the TOTAL label.
    total_rows = []
    for y, x, text, conf in rows:
        low = normalize_numeric_ocr(text).lower()
        if TOTAL_TOKEN_PATTERN.search(low) and "subtotal" not in low:
            total_rows.append((y, x, text, conf))

    if total_rows:
        total_rows.sort(key=lambda item: item[0])
        label_y, label_x, label_text, _ = total_rows[-1]

        # Amount on same row (or nearby row), usually to the right of TOTAL label.
        positional_candidates = []
        for y, x, text, conf in rows:
            if abs(y - label_y) > 32:
                continue
            amt = normalize_amount(text)
            if not amt:
                continue
            value = float(amt)
            if value <= 0 or value > 100000:
                continue

            score = 0.0
            if x > label_x:
                score += 8.0
            score += (32 - min(abs(y - label_y), 32)) / 8.0
            score += conf
            if "." in text or "," in text:
                score += 2.0
            positional_candidates.append((score, value))

        # Also parse amount embedded in the TOTAL row text itself.
        inline_amounts = re.findall(r"\d+[\.,]\d{1,2}", normalize_numeric_ocr(label_text).replace(",", ""))
        for amount in inline_amounts:
            positional_candidates.append((9.5, float(amount)))

        if positional_candidates:
            positional_candidates.sort(key=lambda item: item[0])
            return f"{positional_candidates[-1][1]:.2f}"

    candidates = []
    max_index = max(len(lines) - 1, 1)

    for idx, raw_line in enumerate(lines):
        line = normalize_numeric_ocr(raw_line)
        low = line.lower()

        # Use decimal amounts first; they are the most receipt-like values.
        money_tokens = re.findall(r"\d+[\.,]\d{1,2}", line)
        if not money_tokens:
            money_tokens = re.findall(r"\d+", line)

        for token in money_tokens:
            amt = normalize_amount(token)
            if not amt:
                continue
            value = float(amt)
            if value <= 0 or value > 100000:
                continue

            score = 0.0

            # Strong positive signals.
            if "grand total" in low:
                score += 12
            if "amount due" in low or "balance due" in low or "payable" in low:
                score += 10
            if TOTAL_TOKEN_PATTERN.search(low):
                score += 8

            # Penalties for non-final lines.
            if "subtotal" in low:
                score -= 5
            if "tax" in low or "vat" in low or "gst" in low:
                score -= 3
            if "tip" in low or "discount" in low:
                score -= 2
            if "receipt" in low and "total" not in low:
                score -= 4
            if "invoice" in low and "total" not in low:
                score -= 3

            # Later lines are more likely to contain final payable amount.
            score += (idx / max_index) * 3.5

            # Prefer proper decimals over integer-like ids.
            if "." in token or "," in token:
                score += 2
            else:
                score -= 2

            candidates.append((score, idx, value, raw_line))

    if candidates:
        candidates.sort(key=lambda item: (item[0], item[1], item[2]))
        best = candidates[-1]
        return f"{best[2]:.2f}"

    return None


def normalize_date(raw):
    date_patterns = [
        "%d/%m/%Y",
        "%d-%m-%Y",
        "%Y-%m-%d",
        "%m/%d/%Y",
        "%m-%d-%Y",
        "%d/%m/%y",
        "%m/%d/%y",
    ]
    for pattern in date_patterns:
        try:
            return datetime.strptime(raw, pattern).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return raw


def extract_date(full_text):
    patterns = [
        r"\b\d{2}[/-]\d{2}[/-]\d{4}\b",
        r"\b\d{4}[/-]\d{2}[/-]\d{2}\b",
        r"\b\d{2}[/-]\d{2}[/-]\d{2}\b",
        r"\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{2,4}\b",
    ]
    for pattern in patterns:
        match = re.search(pattern, full_text)
        if match:
            token = match.group()
            # Month name normalization path
            for month_fmt in ["%b %d, %Y", "%B %d, %Y", "%b %d %Y", "%B %d %Y", "%b %d, %y", "%B %d, %y"]:
                try:
                    return datetime.strptime(token, month_fmt).strftime("%Y-%m-%d")
                except ValueError:
                    continue
            return normalize_date(token)
    return None


def extract_currency(full_text):
    text = full_text.upper()
    if "$" in full_text or " USD" in text:
        return "USD"
    if "₹" in full_text or " INR" in text:
        return "INR"
    if "€" in full_text or " EUR" in text:
        return "EUR"
    if "£" in full_text or " GBP" in text:
        return "GBP"
    return "USD"


def extract_data(ocr_result):
    sorted_rows = sort_ocr_lines(ocr_result)
    lines = [row[2] for row in sorted_rows]
    full_text = " ".join(lines)

    vendor = extract_vendor(sorted_rows)
    amount = extract_total_amount(lines, sorted_rows)
    date = extract_date(full_text)
    currency = extract_currency(full_text)
    category = extract_categories(vendor, full_text)

    found_count = sum([1 if vendor else 0, 1 if amount else 0, 1 if date else 0, 1 if currency else 0])
    avg_conf = int(sum(row[3] for row in sorted_rows) / max(len(sorted_rows), 1) * 100)
    confidence = int((found_count / 4) * 70 + min(avg_conf, 100) * 0.30)

    return {
        "vendor": vendor,
        "merchant": vendor,
        "amount": amount or "",
        "date": date or "",
        "currency": currency,
        "category": category,
        "confidence": confidence,
        "raw_text": full_text,
        "engine": {
            "gpu_enabled": USE_GPU,
        },
        "quality": {
            "missing_fields": [
                field
                for field, val in {
                    "vendor": vendor,
                    "amount": amount,
                    "date": date,
                    "currency": currency,
                }.items()
                if not val
            ]
        },
    }

def extract_categories(vendor,full_text=""):
    text = f"{vendor} {full_text}".lower()
    print("Categorization input:", text)
    if any(word in text for word in ["amazon", "flipkart", "myntra", "ebay"]):
        return "Shopping"

    if any(word in text for word in ["uber", "ola", "lyft", "grab"]):
        return "Travel"
    
    if any(word in text for word in ["starbucks", "cafe", "restaurant", "diner", "food"]):
        return "Meals & Entertainment"
    
    if any(word in text for word in ["netflix", "spotify", "hulu", "disney"]):
        return "Software & Subscriptions"
    
    if any(word in text for word in ["walmart", "target", "costco", "grocery"]):
        return "Groceries"
    
    if any(word in text for word in ["shell", "exxon", "chevron", "gas"]):
        return "Gas & Fuel"
    
    if any(word in text for word in ["hotel", "airbnb", "booking"]):
        return "Accommodation"
    
    if any(word in text for word in ["pharmacy", "drugstore", "health"]):
        return "Medical"

    if any(word in text for word in ["Pen","Stationery","Office"]):
        return "Office Supplies"
    
    if any(word in text for word in ["posters","printing","print"]):
        return "Marketing"
    
    if any(word in text for word in ["light","water","electricity","utility"]):
        return "Utilities"
    
    if any (word in text for word in ["course","education","udemy","coursera","learning"]):
        return "Education"
    
    return "Miscellaneous"


@app.route("/extract", methods=["POST"])
def extract():
    if "image" not in request.files:
        return jsonify({"error": "Missing image file"}), 400

    file = request.files["image"]
    if not file.filename:
        return jsonify({"error": "Empty file upload"}), 400

    try:
        t0 = time.time()
        raw_bytes = file.read()
        primary, processed, alt = preprocess_image_bytes(raw_bytes)
        result_primary = reader.readtext(primary, detail=1, paragraph=False)
        data = extract_data(result_primary)

        # Fallback pass only when key fields are missing.
        if data["quality"]["missing_fields"]:
            result_fallback_a = reader.readtext(processed, detail=1, paragraph=False)
            result_fallback_b = reader.readtext(alt, detail=1, paragraph=False)
            combined = result_primary + result_fallback_a + result_fallback_b
            fallback_data = extract_data(combined)
            if fallback_data["confidence"] >= data["confidence"]:
                data = fallback_data

        data["processing_ms"] = int((time.time() - t0) * 1000)
        return jsonify(data)
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/")
def home():
    return "OCR Service Running"


if __name__ == "__main__":
    app.run(port=5001)