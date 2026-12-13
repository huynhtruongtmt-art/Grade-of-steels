"""
Extract targeted Table of Contents, tables, and metallurgy reference snippets
from the two reference PDFs in ./references/ without loading full PDFs into context.

Usage:
  uv run --with pypdf scripts/extract_steel_data.py --mode all
  uv run --with pypdf scripts/extract_steel_data.py --mode toc
  uv run --with pypdf scripts/extract_steel_data.py --mode search
  uv run --with pypdf scripts/extract_steel_data.py --mode pages --book master --pages 120,121,142
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

# Support either PyMuPDF (fitz) or pypdf transparently
try:
    import fitz  # type: ignore

    BACKEND = "pymupdf"
except ImportError:
    from pypdf import PdfReader  # type: ignore

    BACKEND = "pypdf"

ROOT_DIR = Path(__file__).resolve().parent.parent
REFERENCES_DIR = ROOT_DIR / "references"
OUTPUT_DIR = ROOT_DIR / "scripts" / "extracted"

BOOKS = {
    "master": {
        "short_title": "Heat Treatment: Master Control Manual",
        "filename_hint": "master control manual",
    },
    "callister": {
        "short_title": "Materials Science and Engineering: An Introduction (Callister & Rethwisch)",
        "filename_hint": "callister",
    },
}

STEEL_QUERIES: dict[str, dict[str, Any]] = {
    "s45c": {
        "label": "S45C (AISI 1045)",
        "patterns": [r"\b1045\b", r"\bS45C\b", r"\bC45\b"],
    },
    "ss400": {
        "label": "SS400 (ASTM A36 / AISI 1018 / 1020)",
        "patterns": [r"\bA\s?36\b", r"\b1018\b", r"\b1020\b", r"\bSS400\b"],
    },
    "scm440": {
        "label": "SCM440 (AISI 4140)",
        "patterns": [r"\b4140\b", r"\bSCM440\b", r"\b42CrMo4\b"],
    },
    "scr440": {
        "label": "SCr440 (AISI 5140)",
        "patterns": [r"\b5140\b", r"\bSCr440\b", r"\b41Cr4\b"],
    },
    "scm420": {
        "label": "SCM420 (AISI 4118 / 8620)",
        "patterns": [r"\b4118\b", r"\b8620\b", r"\b4120\b", r"\bSCM420\b"],
    },
    "skd11": {
        "label": "SKD11 (AISI D2)",
        "patterns": [r"\bD-?2\b", r"\bSKD11\b", r"\b1\.2379\b"],
    },
    "skd61": {
        "label": "SKD61 (AISI H13)",
        "patterns": [r"\bH-?13\b", r"\bSKD61\b", r"\b1\.2344\b"],
    },
    "suj2": {
        "label": "SUJ2 (AISI 52100 / E52100)",
        "patterns": [r"\bE?52100\b", r"\bSUJ2\b", r"\b100Cr6\b"],
    },
}

METALLURGY_KEYWORDS = [
    r"\bAc\s?1\b",
    r"\bAc\s?3\b",
    r"\bAcm\b",
    r"\bMs\b",
    r"\bMf\b",
    r"austenitiz",
    r"temper(?:ing|ed)?",
    r"quench(?:ing|ed)?",
    r"anneal(?:ing|ed)?",
    r"normaliz(?:ing|ed)?",
    r"carburiz",
    r"harden(?:ing|ability|ess)",
    r"\bHRC\b",
    r"\bHB\b",
    r"composition",
    r"martensit",
    r"yield strength",
    r"tensile strength",
    r"critical temp",
]


def find_pdf(hint: str) -> Path | None:
    if not REFERENCES_DIR.exists():
        return None
    for pdf in REFERENCES_DIR.glob("*.pdf"):
        if hint.lower() in pdf.name.lower():
            return pdf
    return None


def open_pdf_pages(pdf_path: Path) -> tuple[list[str], list[dict[str, Any]], dict[str, Any]]:
    """Return (pages_text, toc_entries, metadata)."""
    pages_text: list[str] = []
    toc_entries: list[dict[str, Any]] = []
    metadata: dict[str, Any] = {}

    if BACKEND == "pymupdf":
        doc = fitz.open(pdf_path)
        metadata = dict(doc.metadata or {})
        raw_toc = doc.get_toc() or []
        for level, title, page_num in raw_toc:
            toc_entries.append({"level": level, "title": title.strip(), "pdf_page": page_num})
        for page in doc:
            pages_text.append(page.get_text("text") or "")
        doc.close()
    else:
        reader = PdfReader(str(pdf_path))
        if reader.metadata:
            metadata = {k.lstrip("/"): str(v) for k, v in reader.metadata.items() if v}

        def walk_outline(items: Any, level: int = 1) -> None:
            for item in items:
                if isinstance(item, list):
                    walk_outline(item, level + 1)
                else:
                    try:
                        title = str(getattr(item, "title", "")).strip()
                        page_idx = reader.get_destination_page_number(item)
                        toc_entries.append(
                            {"level": level, "title": title, "pdf_page": page_idx + 1}
                        )
                    except Exception:
                        continue

        try:
            if reader.outline:
                walk_outline(reader.outline)
        except Exception:
            pass

        for page in reader.pages:
            try:
                pages_text.append(page.extract_text() or "")
            except Exception:
                pages_text.append("")

    return pages_text, toc_entries, metadata


def clean_whitespace(text: str) -> str:
    return re.sub(r"[ \t]+", " ", re.sub(r"\r\n|\r", "\n", text)).strip()


def guess_printed_page(text: str) -> str | None:
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    if not lines:
        return None
    for candidate in (lines[0], lines[-1]):
        m = re.match(r"^(?:page\s*)?(\d{1,4})\b", candidate, re.IGNORECASE)
        if m:
            return m.group(1)
        m_end = re.search(r"\b(\d{1,4})$", candidate)
        if m_end and len(candidate) < 80:
            return m_end.group(1)
    return None


def extract_toc_mode() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    result: dict[str, Any] = {"backend": BACKEND, "books": {}}

    for key, info in BOOKS.items():
        pdf_path = find_pdf(info["filename_hint"])
        if not pdf_path:
            result["books"][key] = {"error": f"PDF not found matching '{info['filename_hint']}'"}
            continue

        pages_text, toc_entries, metadata = open_pdf_pages(pdf_path)

        # Also extract first 20 pages text preview if bookmarks are sparse
        contents_preview: list[dict[str, Any]] = []
        for idx, txt in enumerate(pages_text[:25], start=1):
            if re.search(r"contents|table of|chapter\s+1\b", txt, re.IGNORECASE):
                contents_preview.append(
                    {"pdf_page": idx, "excerpt": clean_whitespace(txt)[:1500]}
                )

        # Filter relevant TOC items
        relevant_toc = [
            entry
            for entry in toc_entries
            if re.search(
                r"steel|heat|treat|harden|temper|quench|anneal|normaliz|carbur|tool|alloy|carbon|iron|phase|ttt|cct|martensit|appendix|composition|mechanical|propert|critical|transform",
                entry["title"],
                re.IGNORECASE,
            )
        ]

        result["books"][key] = {
            "short_title": info["short_title"],
            "file": pdf_path.name,
            "page_count": len(pages_text),
            "metadata": metadata,
            "toc_total": len(toc_entries),
            "relevant_toc": relevant_toc[:120],
            "contents_pages_preview": contents_preview[:10],
        }

    out_file = OUTPUT_DIR / "toc.json"
    out_file.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[TOC] Saved to {out_file} (backend={BACKEND})")
    for key, b in result["books"].items():
        if "error" in b:
            print(f"  - {key}: {b['error']}")
        else:
            print(
                f"  - {key}: {b['page_count']} pages, {b['toc_total']} TOC entries, "
                f"{len(b['relevant_toc'])} relevant TOC entries"
            )


def extract_search_mode() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    kw_regexes = [re.compile(p, re.IGNORECASE) for p in METALLURGY_KEYWORDS]

    output: dict[str, Any] = {"backend": BACKEND, "steels": {}, "reference_tables": {}}

    for steel_id, cfg in STEEL_QUERIES.items():
        output["steels"][steel_id] = {"label": cfg["label"], "matches": []}

    for key, info in BOOKS.items():
        pdf_path = find_pdf(info["filename_hint"])
        if not pdf_path:
            continue

        pages_text, _, _ = open_pdf_pages(pdf_path)

        # Track general tables (critical temps, chemical composition, AISI/SAE tables)
        table_hits: list[dict[str, Any]] = []

        for page_num, raw_text in enumerate(pages_text, start=1):
            if not raw_text or len(raw_text.strip()) < 30:
                continue
            text = clean_whitespace(raw_text)
            printed_page = guess_printed_page(raw_text)

            # Check metallurgy keyword hits on this page
            kw_hits = [r.pattern for r in kw_regexes if r.search(text)]

            # Check for general critical temperature / composition tables
            if (
                re.search(r"\bAc\s?1\b.*\bAc\s?3\b|\bcritical\s+temp", text, re.IGNORECASE)
                and len(kw_hits) >= 2
            ):
                table_hits.append(
                    {
                        "pdf_page": page_num,
                        "printed_page": printed_page,
                        "kw_count": len(kw_hits),
                        "excerpt": text[:900],
                    }
                )

            # Check each steel grade
            for steel_id, cfg in STEEL_QUERIES.items():
                steel_matches: list[re.Match[str]] = []
                for pat in cfg["patterns"]:
                    for m in re.finditer(pat, text):
                        steel_matches.append(m)

                if not steel_matches:
                    continue

                # Avoid noisy matches for D2/H13/A36 unless metallurgy context is present
                if steel_id in ("skd11", "skd61", "ss400") and len(kw_hits) < 2:
                    continue

                score = len(steel_matches) * 2 + len(kw_hits) * 3
                if re.search(r"table\s+\d", text, re.IGNORECASE):
                    score += 3
                if re.search(r"\bAc\s?1\b|\bAc\s?3\b|\bMs\b|austenitiz|temper", text, re.IGNORECASE):
                    score += 4

                first = steel_matches[0]
                start = max(0, first.start() - 350)
                end = min(len(text), first.end() + 500)
                snippet = text[start:end]

                output["steels"][steel_id]["matches"].append(
                    {
                        "book": key,
                        "book_title": info["short_title"],
                        "pdf_page": page_num,
                        "printed_page": printed_page,
                        "score": score,
                        "hit_count": len(steel_matches),
                        "keywords_found": len(kw_hits),
                        "snippet": snippet,
                    }
                )

        table_hits.sort(key=lambda x: x["kw_count"], reverse=True)
        output["reference_tables"][key] = table_hits[:15]

    # Sort and keep top 8 matches per steel per book (up to 12 total)
    for steel_id, data in output["steels"].items():
        data["matches"].sort(key=lambda x: x["score"], reverse=True)
        data["total_raw_matches"] = len(data["matches"])
        data["matches"] = data["matches"][:12]

    out_file = OUTPUT_DIR / "steel_snippets.json"
    out_file.write_text(json.dumps(output, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[SEARCH] Saved to {out_file} (backend={BACKEND})")
    for steel_id, data in output["steels"].items():
        print(
            f"  - {steel_id:7s} ({data['label']}): "
            f"{data['total_raw_matches']} pages matched (kept top {len(data['matches'])})"
        )


def extract_pages_mode(book_key: str, pages_spec: str) -> None:
    if book_key not in BOOKS:
        raise SystemExit(f"Unknown book key '{book_key}'. Choose from: {list(BOOKS.keys())}")
    pdf_path = find_pdf(BOOKS[book_key]["filename_hint"])
    if not pdf_path:
        raise SystemExit(f"PDF not found for '{book_key}'")

    page_nums = sorted({int(p.strip()) for p in pages_spec.split(",") if p.strip().isdigit()})
    pages_text, _, _ = open_pdf_pages(pdf_path)

    for p in page_nums:
        if 1 <= p <= len(pages_text):
            print(f"\n================ {book_key.upper()} PDF PAGE {p} ================")
            print(clean_whitespace(pages_text[p - 1])[:3500])
        else:
            print(f"\n[WARN] Page {p} out of range (1..{len(pages_text)})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract targeted steel data from reference PDFs")
    parser.add_argument("--mode", choices=["toc", "search", "pages", "all"], default="all")
    parser.add_argument("--book", choices=list(BOOKS.keys()), default="master")
    parser.add_argument("--pages", default="", help="Comma-separated 1-based PDF page numbers")
    args = parser.parse_args()

    if args.mode in ("toc", "all"):
        extract_toc_mode()
    if args.mode in ("search", "all"):
        extract_search_mode()
    if args.mode == "pages":
        extract_pages_mode(args.book, args.pages)


if __name__ == "__main__":
    main()
