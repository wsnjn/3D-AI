# convert/convert_pdf_to_docx.py
import sys
from pdf2docx import Converter
import os

if len(sys.argv) != 3:
    print("Usage: python convert_pdf_to_docx.py input.pdf output.docx")
    sys.exit(1)

input_pdf = sys.argv[1]
output_docx = sys.argv[2]

# 转换 PDF 为 DOCX
cv = Converter(input_pdf)
cv.convert(output_docx)
cv.close()

print(f"转换完成：{output_docx}")
