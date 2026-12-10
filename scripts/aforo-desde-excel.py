"""Genera db/migraciones/008_aforo_tanques.sql desde «Reporte inventarios tanques …xls».

Uso (el .xls es de Kamca y no va en git):
  soffice --headless --convert-to xlsx --outdir /ruta/salida "Reporte ….xls"
  python3 -I scripts/aforo-desde-excel.py /ruta/salida/Reporte….xlsx > db/migraciones/008_aforo_tanques.sql
Requiere openpyxl. Lee la tabla de aforo (columnas A=mm, B=bbl) de cada hoja «TK …».
"""
import json, sys
import openpyxl

HOJAS = [('101', 'TK 101'), ('102', 'TK 102'), ('103', 'TK 103'), ('104', 'TK 104'),
         ('105', 'TK 105'), ('111', 'TK 111'), ('112', 'TK112')]

wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
print("-- KAM-11: tablas de aforo (mm → bbl) del «Reporte inventarios tanques 09-DIC-2026», una fila por tanque")
print("-- (arreglo JSON, índice = mm − mm_inicial). Generado con scripts/aforo-desde-excel.py; no editar a mano.\n")
for id_, hoja in HOJAS:
    ws = wb[hoja]
    filas = [(ws.cell(r, 1).value, ws.cell(r, 2).value) for r in range(1, ws.max_row + 1)
             if isinstance(ws.cell(r, 1).value, (int, float)) and isinstance(ws.cell(r, 2).value, (int, float))]
    mm = [int(a) for a, _ in filas]
    assert mm == list(range(mm[0], mm[0] + len(mm))), f'{hoja}: la tabla no avanza de 1 en 1 mm'
    bbl = [round(float(b), 2) for _, b in filas]
    assert all(bbl[i] <= bbl[i + 1] for i in range(len(bbl) - 1)), f'{hoja}: aforo no creciente'
    print(f"INSERT INTO aforo_tanque (tanque, mm_inicial, paso_mm, bbl) VALUES ('{id_}', {mm[0]}, 1, '{json.dumps(bbl, separators=(',', ':'))}');")
