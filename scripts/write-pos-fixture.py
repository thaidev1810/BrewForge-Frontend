"""Write a genuine minimal XLSX technical fixture to the ignored test directory."""
import json
import pathlib
import sys
import zipfile
from xml.sax.saxutils import escape

target = pathlib.Path(sys.argv[1]).resolve()
root = pathlib.Path("e2e-private").resolve()
if not target.is_relative_to(root) or target.suffix != ".xlsx":
    raise ValueError("Fixture target must remain in e2e-private")
rows = json.loads(sys.argv[2])
sheet_rows = []
for row_index, row in enumerate(rows, 1):
    cells = [f'<c r="{chr(65 + column)}{row_index}" t="inlineStr"><is><t>{escape(str(value))}</t></is></c>' for column, value in enumerate(row)]
    sheet_rows.append(f'<row r="{row_index}">' + "".join(cells) + "</row>")
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as package:
    package.writestr("[Content_Types].xml", '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
    package.writestr("_rels/.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
    package.writestr("xl/workbook.xml", '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Synthetic POS" sheetId="1" r:id="rId1"/></sheets></workbook>')
    package.writestr("xl/_rels/workbook.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
    package.writestr("xl/worksheets/sheet1.xml", '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + "".join(sheet_rows) + '</sheetData></worksheet>')
