"""
Fixes PDF title metadata for product brochures — v2.

The first pass only rewrote the classic /Info dictionary /Title field.
Some of these brochures (built from a resignation-letter template) also
carry a separate XMP metadata stream with its own dc:title field. Chrome's
built-in PDF viewer (PDFium) reads XMP *after* the Info dictionary and
overrides it — which is exactly why the tab briefly showed the correct
title, then flipped back to the old one.

This version rewrites the /Info /Title AND strips the XMP metadata stream
entirely, so there's nothing left to override it.

Usage (run on the server, inside the venv):
    python fix_brochure_titles_v2.py /home/ubuntu/segritech/backend/media/brochures
    python fix_brochure_titles_v2.py /home/ubuntu/segritech/backend/static/brochures
"""

import sys
import os
from pypdf import PdfReader, PdfWriter


def clean_title_from_filename(filename: str) -> str:
    name = os.path.splitext(filename)[0]
    name = name.replace('_', ' ').replace('-', ' ')
    name = ' '.join(name.split())
    return name


def fix_pdf_metadata(path: str, title: str = None) -> bool:
    try:
        reader = PdfReader(path)
        writer = PdfWriter()
        for page in reader.pages:
            writer.add_page(page)

        final_title = title or clean_title_from_filename(os.path.basename(path))

        # 1. Rewrite the classic Info dictionary title
        writer.add_metadata({
            "/Title": final_title,
            "/Author": "Segritech",
            "/Subject": "",
            "/Keywords": "",
            "/Creator": "Segritech",
            "/Producer": "Segritech",
        })

        # 2. Strip any XMP metadata stream entirely — this is the piece
        #    that was overriding the Info dict title in Chrome's viewer.
        try:
            writer.xmp_metadata = None
        except Exception:
            pass

        # Belt-and-suspenders: some pypdf versions store XMP under the
        # writer's root object as /Metadata — remove it if present.
        try:
            root = writer._root_object
            if "/Metadata" in root:
                del root["/Metadata"]
        except Exception:
            pass

        tmp_path = path + ".tmp"
        with open(tmp_path, "wb") as f:
            writer.write(f)
        os.replace(tmp_path, path)
        return True
    except Exception as e:
        print(f"  ERROR: {e}")
        return False


def main():
    if len(sys.argv) < 2:
        print("Usage: python fix_brochure_titles_v2.py <brochures_folder>")
        sys.exit(1)

    folder = sys.argv[1]
    if not os.path.isdir(folder):
        print(f"Not a directory: {folder}")
        sys.exit(1)

    pdfs = [f for f in os.listdir(folder) if f.lower().endswith(".pdf")]
    if not pdfs:
        print(f"No PDFs found in {folder}")
        return

    print(f"Found {len(pdfs)} PDF(s) in {folder}\n")
    for filename in pdfs:
        path = os.path.join(folder, filename)
        title = clean_title_from_filename(filename)
        print(f"Processing: {filename}")
        print(f"  New title: {title}")
        ok = fix_pdf_metadata(path, title)
        print(f"  {'Done' if ok else 'Failed'}\n")


if __name__ == "__main__":
    main()