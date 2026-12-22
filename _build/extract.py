# -*- coding: utf-8 -*-
"""Doc file Excel 'Tong Cong Thang 11_2026.xlsx' -> data.json (63 khoan chi).

Chay:  python extract.py "duong/dan/Tổng Công Tháng 11_2026.xlsx"
Neu khong truyen duong dan, script tim file trong thu muc uploads cua phien lam viec.
Can: pip install openpyxl
"""
import io, json, os, re, sys, datetime

try:
    import openpyxl
except ImportError:
    sys.exit('Thieu openpyxl: chay "pip install openpyxl" truoc.')

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_XLSX = os.path.join(os.path.dirname(HERE), 'uploads', 'Tổng Công Tháng 11_2026.xlsx')

# Sua ten cho dong nhat cach viet (ten goc trong Excel -> ten hien thi)
NAME_FIX = {
    'swat pro 40ec': 'Swat Pro 40EC',
    'mkp clover': 'MKP Clover',
    'lân canxi': 'Lân canxi',
    'kali sulphate': 'Kali Sulphate',
    'cóc thần agovina': 'Cóc thần Agovina',
    'thibizol': 'Thibizol',
    'tb uron tb': 'TB Uron TB',
    'owen extra 200ml': 'Owen Extra 200ml',
    'phyto fos 30 20 happy': 'Phyto Fos 30-20 Happy',
}
# Muc "Khac" cua cac tuan: giu cach viet gon, de doc
KHAC_FIX = {
    'tiền điện t9 + t10': 'Tiền điện tháng 9 + 10',
    'trả tiền ship thuốc xịt': 'Trả tiền ship thuốc xịt',
    'khoá, nối, cần phun thuốc': 'Khoá, nối, cần phun thuốc',
}
T11_FIX = {
    'công múc hồ nổi+ sửa đường': 'Công múc hồ nổi + sửa đường',
    'bạt hồ nổi': 'Bạt hồ nổi',
    'lương a mạnh': 'Lương A Mạnh',
    'lương huy': 'Lương Huy',
    'chi phí visa a thảo': 'Chi phí Visa A Thảo',
    'dây pet buộc cành': 'Dây PET buộc cành',
    'cùm 20cm buộc cành': 'Cùm 20cm buộc cành',
}
# Muc "Khác" cua tung tuan: ten -> hang muc
KHAC_CAT = [
    ('tiền điện', 'khac'),
    ('xăng', 'khac'),
    ('ship', 'khac'),
    ('khoá', 'cong-trinh'),
]
T11_ROWS = {
    122: ('cong-trinh', 'Công múc hồ nổi + sửa đường'),
    123: ('cong-trinh', 'Bạt hồ nổi'),
    125: ('luong', 'Lương A Mạnh'),
    126: ('luong', 'Lương Huy'),
    127: ('luong', 'Chi phí Visa A Thảo'),
    128: ('vat-tu-lk', 'Dây PET buộc cành'),
    129: ('vat-tu-lk', 'Cùm 20cm buộc cành'),
}
WEEK_END = {1: 7, 2: 14, 3: 21, 4: 28}

CATS = {
    'vat-tu': {'name': 'Phân bón & thuốc', 'desc': 'Thuốc BVTV, phân bón, dinh dưỡng'},
    'cong': {'name': 'Công thuê', 'desc': 'Người làm công theo ngày, 300.000 đ/công'},
    'cong-trinh': {'name': 'Công trình & sửa chữa', 'desc': 'Hồ nổi, sửa đường, thiết bị phun'},
    'vat-tu-lk': {'name': 'Vật tư buộc cành', 'desc': 'Dây PET, cùm buộc cành'},
    'luong': {'name': 'Lương & nhân sự', 'desc': 'Lương cán bộ, chi phí visa'},
    'khac': {'name': 'Chi phí khác', 'desc': 'Điện, xăng, ship, phí lặt vặt'},
}


def fixpt(name):
    return NAME_FIX.get(name.strip().lower(), name.strip())


def num(v):
    if v is None or v == '' or isinstance(v, bool):
        return None
    try:
        return int(round(float(v)))
    except (TypeError, ValueError):
        return None


def day_from(v):
    """'02/11 (Thứ Hai)' hoac datetime -> '2026-11-02'."""
    if isinstance(v, (datetime.datetime, datetime.date)):
        return '2026-%02d-%02d' % (v.month, v.day)
    m = re.search(r'(\d{1,2})/(\d{1,2})', str(v or ''))
    return '2026-%02d-%02d' % (int(m.group(2)), int(m.group(1))) if m else None


def extract(xlsx_path):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    ws = wb.worksheets[0]
    items = []

    def add(**kw):
        it = {'id': 'c%03d' % (len(items) + 1)}
        it.update(kw)
        items.append(it)

    # --- 4 tuan cong nhat: dong 4..75 ---
    week, carry_date = None, None
    for r in range(2, 76):
        a, b, c, d, e, f = [ws.cell(r, col).value for col in range(1, 7)]
        if isinstance(a, str) and 'TUẦN' in a.upper():
            week = int(re.search(r'(\d)', a).group(1))
            carry_date = None
            continue
        if week is None:
            continue
        if a is not None:
            carry_date = day_from(a)           # '02/11 (Thứ Hai)'
            if carry_date is None:             # o ghi 'Khác' -> ngay cuoi tuan
                carry_date = '2026-11-%02d' % WEEK_END[week]
        if not b or num(e) is None or num(e) == 0:
            continue
        name = str(b).strip()
        name = KHAC_FIX.get(name.lower(), name)
        if name.lower() == 'công':
            add(date=carry_date, cat='cong', name='Người làm công', qty=num(c), unit='công',
                price=num(d) or 300000, amount=num(e), src='T%d' % week)
        else:
            cat = next((k for key, k in KHAC_CAT if key in name.lower()), 'khac')
            add(date='2026-11-%02d' % WEEK_END[week], cat=cat, name=name, qty=None, unit=None, price=None,
                amount=num(e), src='T%d' % week,
                note='Ghi ở mục "Khác" của tuần %d, không ghi ngày cụ thể' % week, est=1)

    # --- Chi Mua Phan Thuoc: dong 82..107 ---
    carry_date = None
    for r in range(82, 108):
        a, b, c, d, e, f = [ws.cell(r, col).value for col in range(1, 7)]
        if a is not None:
            carry_date = day_from(a)
        if not b or e is None:
            continue
        item = dict(date=carry_date, cat='vat-tu', name=fixpt(str(b)), qty=num(c), unit='', price=num(d),
                    amount=num(e), src='PT')
        if f:
            item['note'] = str(f).strip()
        add(**item)

    # --- Bang Tong Tien Thang 11: dong 122..129 ---
    for r in sorted(T11_ROWS):
        cat, name = T11_ROWS[r]
        b, c, e = ws.cell(r, 2).value, ws.cell(r, 3).value, ws.cell(r, 5).value
        if e is None:
            continue
        qty, unit = None, None
        if isinstance(c, str):
            m = re.match(r'\s*(\d+)\s*(.*)', c)
            if m:
                qty, unit = int(m.group(1)), m.group(2).strip()
        elif c is not None:
            qty = num(c)
        add(date='2026-11-30', cat=cat, name=name, qty=qty, unit=unit, price=None, amount=num(e), src='T11',
            note='Dòng %d của bảng "Tổng Tiền Tháng 11_2026", không ghi ngày cụ thể' % r, est=1)

    data = {
        'meta': {'title': 'Tổng công tháng 11/2026', 'month': '2026-11', 'monthLabel': 'Tháng 11 · 2026',
                 'source': 'Tổng Công Tháng 11_2026.xlsx', 'generated': datetime.date.today().isoformat()},
        'cats': CATS,
        'items': items,
    }
    return data


def main():
    xlsx = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_XLSX
    data = extract(xlsx)
    out = os.path.join(HERE, 'data.json')
    with io.open(out, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    total = sum(i['amount'] for i in data['items'])
    print('data.json: %d khoan | tong %s d' % (len(data['items']), format(total, ',')))
    if total != 465863000 or len(data['items']) != 63:
        sys.exit('CANH BAO: tong/so khoan khong khop Excel (o E131 = 465.863.000 d, 63 khoan).')


if __name__ == '__main__':
    main()
