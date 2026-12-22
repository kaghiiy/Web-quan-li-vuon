# Sổ chi tiêu vườn sầu riêng

Trang web theo dõi chi tiêu cho vườn, dựng từ file **Tổng Công Tháng 11_2026.xlsx** (63 khoản, 465.863.000 đ).
Dùng được trên máy tính và điện thoại, không cần cài đặt, không cần mạng — mọi dữ liệu nằm ngay trong trình duyệt của anh.

## Mở trang

- **Cách nhanh:** bấm đúp vào `index.html`.
- Trang cần đặt cạnh `config.js` (hoặc chỉ riêng `index.html` cũng vẫn chạy).

## Có gì trong trang (bản v2)

| Tính năng | Cách dùng |
|---|---|
| **Giao diện Sáng / Tối** | Nút tròn mặt trăng / mặt trời ở góc phải trên. Đổi xong nhớ luôn cho lần mở sau (lưu trên thiết bị). Giao diện tối dùng nền xanh rừng đêm, chữ kem, chi tiết vàng champagne. |
| **3 ngôn ngữ** | Nút `VI` trên thanh trên → chọn **Tiếng Việt**, **English**, **中文**. Đổi cả chữ giao diện lẫn cách viết số, tên tháng, đơn vị tiền (vi: `465.863.000 đ` · en: `465,863,000` · zh: `465,863,000`). |
| **Chọn tháng** | Nút tên tháng (ví dụ `Tháng 11 · 2026`) trên thanh trên → danh sách các tháng đã có trong sổ, kèm số khoản và tổng tiền. Chọn một tháng để xem; nút thùng rác cạnh từng tháng để **xoá tháng** khỏi sổ (có hỏi lại và hoàn tác được). |
| **Nhập từ Excel** | Nút mũi tên đi lên (cạnh nút xuất CSV) hoặc mục **“Thêm tháng từ Excel”** trong menu tháng. Chọn tệp `.xlsx` / `.xlsm` (kéo thả cũng được) → xem trước → **Lưu vào sổ**. |
| **Thêm khoản chi** | Nút **Thêm khoản chi** (hoặc nút tròn ở điện thoại): ngày, hạng mục, tên, số lượng × đơn giá (tự tính thành tiền), ghi chú. Khoản thêm lưu trên thiết bị đó; xoá / hoàn tác / **Khôi phục số liệu gốc** đều được. |
| **Sửa khoản chi** | Trong **Sổ chi tiết**, rê chuột lên một dòng (trên điện thoại: nút bút chì luôn hiện) → bấm **bút chì** để sửa ngày, hạng mục, tên, số lượng, đơn giá, thành tiền, ghi chú. Sửa được cả khoản từ Excel lẫn khoản tự thêm; tổng tháng, biểu đồ, lịch cập nhật ngay. Khoản đã sửa có chữ *đã sửa* màu vàng và tên in nghiêng. Bản sửa lưu trên thiết bị; nút **Hoàn tác** ngay sau khi lưu hoặc **Khôi phục số liệu gốc** để trả tháng về như ban đầu. Nhập lại Excel cho tháng đó cũng sẽ thay hết bản sửa. |
| **Xuất CSV** | Nút tải xuống cạnh nút nhập: xuất tháng đang xem (hoặc chỉ một hạng mục nếu đang lọc) ra tệp CSV mở được bằng Excel. |

Ba màn hình chính không đổi: **Tổng quan** (số tổng, thẻ nổi bật, biểu đồ 4 tuần, top khoản lớn, lịch tháng), **Phân tích** (4 chỉ số, thanh 6 hạng mục, biểu đồ tròn, top 10 khoản, cấu trúc theo bảng “Tổng Tiền”), **Sổ chi tiết** (danh sách theo ngày, tìm không dấu, lọc hạng mục / ngày).

Phím tắt: ở thanh chọn màn hình, `←` `→` (hoặc `Home` / `End`) để chuyển màn hình; `Esc` đóng menu, hộp thoại. Trên điện thoại, nút tròn dấu cộng ở góc dưới phải là nút thêm khoản chi.

## Nhập dữ liệu từ Excel

Trang đọc tệp **ngay trên máy** (không gửi lên mạng, dùng được cả khi mở bằng cách bấm đúp `index.html`). Nhận hai kiểu bảng:

1. **Mẫu “Tổng Công” của vườn** — giống tệp tháng 11 gốc: các khối “CÔNG TUẦN 1…4”, “Chi Mua Phân Thuốc”, bảng “Tổng Tiền Tháng MM_YYYY”. Tên khoản, cách gom ngày không ghi rõ và cách chia hạng mục giống hệt v1, nên nhập lại tệp tháng 11 sẽ ra đúng 63 khoản / 465.863.000 đ.
2. **Bảng chi tiêu phẳng** — mỗi dòng một khoản, cần có cột **Ngày**, **Khoản chi**, **Số tiền**; tuỳ chọn thêm Số lượng, Đơn giá, Ghi chú, Hạng mục (nhận tiêu đề tiếng Việt, tiếng Anh hoặc tiếng Trung, có dấu hay không dấu). Hạng mục được đoán theo tên khoản chi, hoặc lấy theo cột “Hạng mục” nếu có. Ngày có thể là ngày thật (`2/11/2026`, `2026-11-02`) hoặc chỉ có tháng/năm ở ô tiêu đề.
3. **Tệp có nhiều tháng** — nếu trong tệp có số liệu của nhiều tháng (nhiều trang tính, hoặc dữ liệu nhiều tháng trong một trang), trang sẽ cho chọn tháng để xem trước rồi lưu từng tháng vào sổ.

Ở bước xem trước, trang hiện: số khoản, tổng tiền, số ngày có chi, số khoản phải ước lượng ngày, bảng các khoản, và cảnh báo nếu tổng lệch so với ô “Tổng tiền” trong tệp. Nếu tháng đó **đã có trong sổ**, trang báo rõ là sẽ **thay thế toàn bộ** số liệu tháng đó (kể cả khoản đã thêm tay) — muốn giữ thì chọn tháng khác.

Tệp không đúng định dạng sẽ báo lý do cụ thể: tệp Excel cũ `.xls` (cần mở bằng Excel rồi lưu thành `.xlsx`), tệp hỏng, hoặc không tìm thấy bảng chi tiêu. Tệp cũ kiểu `.xls`, `.csv`, `.ods` chưa đọc trực tiếp được.

## Số liệu lấy từ đâu (tháng 11/2026)

Toàn bộ 63 khoản chi được chép từ file Excel gốc, **tổng khớp đúng ô “Tổng Tiền” 465.863.000 đ**:

| Hạng mục | Số khoản | Số tiền | Tỉ trọng |
|---|---:|---:|---:|
| Phân bón & thuốc | 26 | 310.455.000 đ | 66,6% |
| Công trình & sửa chữa | 3 | 64.493.000 đ | 13,8% |
| Công thuê (người làm công) | 24 | 43.500.000 đ | 9,3% |
| Lương & nhân sự | 3 | 27.000.000 đ | 5,8% |
| Vật tư buộc cành | 2 | 18.800.000 đ | 4,0% |
| Chi phí khác | 5 | 1.615.000 đ | 0,3% |

**Lưu ý về ngày tháng (có đánh dấu “ước lượng ngày” trong Sổ chi tiết):**

- Các khoản ghi ở mục “Khác” của từng tuần (tiền điện, xăng, ship thuốc, khoá – nối – cần phun thuốc) trong file gốc không có ngày cụ thể → xếp vào ngày cuối tuần đó (07/11, 14/11, 21/11, 28/11).
- Các dòng phát sinh cuối tháng (công múc hồ nổi, bạt hồ nổi, lương, visa, dây PET, cùm) không ghi ngày → xếp vào 30/11.
- Riêng **Xăng** xuất hiện 3 lần (300.000 + 200.000 + 300.000 đ) → tổng 800.000 đ, được gộp thành 1 dòng trong “Top khoản chi”.
- Mục “Chi Mua Phân Thuốc” ở bảng tổng 310.455.000 đ đã được tách thành 26 dòng chi tiết theo đúng ngày ghi trong bảng (02/11, 18/11, 22/11), nên không cộng trùng.
- Tuần 1–4 theo đúng bảng gốc (công nhật + chi phí khác): T1 12,6 tr · T2 9,3 tr · T3 8,815 tr · T4 17,545 tr = 48,26 tr. Nút “Gồm phân thuốc” xếp thêm 310,46 triệu phân thuốc vào tuần có ngày mua (02/11 → Tuần 1: 171,955 tr; 18/11 → Tuần 3: 4 tr; 22/11 → Tuần 4: 134,5 tr) và dồn các khoản không ghi ngày của bảng “Tổng Tiền” (107,148 tr) vào cột Cuối tháng, để thấy đúng dòng tiền thực tế: T1 184,555 tr · T2 9,3 tr · T3 12,815 tr · T4 152,045 tr · Cuối tháng 107,148 tr.
- Người làm công được trả 300.000 đ/công cho cả 145 công trong tháng.

## Dữ liệu được lưu ở đâu

- Tháng 11/2026 (dữ liệu gốc) nằm sẵn trong `index.html`.
- Các thay đổi của anh (tháng nhập thêm, khoản thêm tay, khoản đã xoá, khoản đã sửa, giao diện sáng/tối, ngôn ngữ, tháng đang xem) được lưu trong **localStorage** của trình duyệt trên chính thiết bị đó, dưới khoá `vuonSauRieng.v2`.
- Không có tài khoản, không đồng bộ giữa các thiết bị: máy tính và điện thoại là hai sổ riêng. Muốn chuyển số liệu sang máy khác thì nhập lại tệp Excel, hoặc dùng **Tải CSV** rồi mở bằng Excel.
- Xoá dữ liệu trình duyệt (hoặc dùng tab ẩn danh) sẽ mất các tháng đã nhập và khoản thêm — dữ liệu gốc tháng 11 vẫn còn.
- Trình duyệt chặn localStorage (chế độ riêng tư) thì trang vẫn chạy, chỉ không nhớ được thay đổi sau khi đóng.

## Đưa lên mạng (để mở trên điện thoại)

Chỉ cần tải 2 tệp `index.html` và `config.js` lên một trong các chỗ sau (miễn phí):

1. **Netlify Drop** – vào `app.netlify.com/drop`, kéo thả thư mục chứa 2 tệp vào, có link dùng ngay.
2. **GitHub Pages** – tạo kho chứa, đưa 2 tệp lên nhánh `main`, bật Pages trong Settings.
3. Hoặc gửi thẳng 2 tệp qua Zalo/Drive, mở `index.html` bằng trình duyệt điện thoại (Chrome/Safari đều mở được).

## Phông chữ

Trang ưu tiên **Neue Haas Grotesk Display / Text Pro** nếu máy có cài, rồi đến **Inter** (đã nhúng sẵn trong `index.html`, có đủ dấu tiếng Việt) nên chữ luôn hiển thị đẹp kể cả khi thiếu phông và không cần mạng. Chữ Trung dùng phông có sẵn của máy (PingFang SC, Microsoft YaHei, Noto Sans SC).

Muốn dùng Neue Haas Grotesk thật trên mọi thiết bị:

1. Vào Adobe Fonts, thêm bộ **Neue Haas Grotesk** vào một Web Project → Adobe cấp mã dạng `use.typekit.net/abc1234.css`.
2. Mở `config.js` bằng Notepad, điền mã vào `window.FONTS_KIT = "abc1234";` rồi lưu.
3. Tải lại trang. (Xem trước trên máy này cần mạng để Adobe phục vụ phông.)

Lưu ý: Neue Haas Grotesk là phông thương mại của Monotype, không có đủ dấu tiếng Việt trong bản gốc → trình duyệt sẽ tự ghép dấu tiếng Việt từ Inter; chữ không dấu và số dùng Neue Haas Grotesk.

## Muốn sửa nội dung

`index.html` là một tệp duy nhất (CSS + JS + dữ liệu nhúng bên trong). Bản nguồn nằm trong `_build/`:

- `src/head.html`, `src/body.html` — khung trang
- `src/style-*.css` — giao diện (base, hero, analysis, ledger, patch)
- `src/app-i18n.js` — chữ của 3 ngôn ngữ (vi / en / zh)
- `src/xlsx-lite.js` — bộ đọc .xlsx chạy offline trong trình duyệt
- `src/app-core.js` — dữ liệu, tính toán, định dạng số, lưu trữ
- `src/app-ui.js` — vẽ các màn hình
- `src/app-import.js` — nhận dạng và phân tích bảng Excel
- `src/app-events.js` — các thao tác: đổi giao diện, ngôn ngữ, tháng, thêm/xoá, nhập, CSV
- `data.json` — 63 khoản chi tháng 11; `extract.py` — đọc lại file Excel gốc để sinh `data.json`
- `test/` — các bài kiểm thử tự động (Playwright): `func2.py` (bản v2), `edge2.py` (màn hình nhỏ, file://, lỗi nhập tệp)

Sau khi sửa, chạy `python build.py` (trong `_build/`) để tạo lại `index.html`.
Từ nay muốn thêm tháng mới thì không cần sửa code: mở trang → **Nhập từ Excel** → chọn tệp tháng đó → lưu.

## Giới hạn hiện tại

- Số liệu lưu cục bộ trên từng thiết bị, chưa đồng bộ giữa điện thoại và máy tính, chưa có đăng nhập.
- Chỉ đọc `.xlsx` / `.xlsm`; không đọc `.xls` cũ, `.csv` hay Google Sheets trực tuyến.
- Bảng phẳng cần đủ 3 cột Ngày – Khoản chi – Số tiền và ngày hợp lệ.
