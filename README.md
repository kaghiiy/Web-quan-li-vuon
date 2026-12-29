# Sổ chi tiêu vườn sầu riêng

Trang web theo dõi chi tiêu cho vườn, dựng từ file **Tổng Công Tháng 11_2026.xlsx** (63 khoản, 465.863.000 đ).
Dùng được trên máy tính và điện thoại, không cần cài đặt. Chưa điền Firebase (mặc định) thì chạy hoàn toàn trên máy, không cần mạng — mọi dữ liệu nằm trong trình duyệt của anh. Điền Firebase theo mục **“Đưa lên mạng & nhiều người cùng xem”** thì cả nhà cùng xem một sổ chung, cập nhật trực tiếp.

## Mở trang

- **Cách nhanh:** bấm đúp vào `index.html`.
- Trang cần đặt cạnh `config.js` (hoặc chỉ riêng `index.html` cũng vẫn chạy).
- Bộ tệp để đưa lên mạng gồm 3 tệp: `index.html`, `config.js`, `firestore.rules` (tệp cuối là quy tắc bảo mật của Firebase — dán vào Firebase Console, không cần tải lên hosting).

## Có gì trong trang (bản v2.3)

| Tính năng | Cách dùng |
|---|---|
| **Giao diện Sáng / Tối** | Nút tròn mặt trăng / mặt trời ở góc phải trên. Đổi xong nhớ luôn cho lần mở sau (lưu trên thiết bị). Giao diện tối dùng nền xanh rừng đêm, chữ kem, chi tiết vàng champagne. |
| **3 ngôn ngữ** | Nút `VI` trên thanh trên → chọn **Tiếng Việt**, **English**, **中文**. Đổi cả chữ giao diện lẫn cách viết số, tên tháng, đơn vị tiền (vi: `465.863.000 đ` · en: `465,863,000` · zh: `465,863,000`). |
| **Chọn tháng** | Nút tên tháng (ví dụ `Tháng 11 · 2026`) trên thanh trên → danh sách các tháng đã có trong sổ, kèm số khoản và tổng tiền. Chọn một tháng để xem; nút thùng rác cạnh từng tháng để **xoá tháng** khỏi sổ (có hỏi lại và hoàn tác được). |
| **Nhập từ Excel** | Mở menu tháng (nút tên tháng trên thanh trên) → mục **“Thêm tháng từ Excel”**. Chọn tệp `.xlsx` / `.xlsm` (kéo thả cũng được) → xem trước → **Lưu vào sổ**. (Hai nút Nhập Excel và Tải CSV ở đầu trang đã bỏ cho thanh trên gọn hơn.) |
| **Thêm khoản chi** | Nút **Thêm khoản chi** (hoặc nút tròn ở điện thoại): ngày, hạng mục, tên, số lượng × đơn giá (tự tính thành tiền), ghi chú. Khoản thêm lưu trên thiết bị đó; xoá / hoàn tác / **Khôi phục số liệu gốc** đều được. |
| **Sửa khoản chi** | Trong **Sổ chi tiết**, rê chuột lên một dòng (trên điện thoại: nút bút chì luôn hiện) → bấm **bút chì** để sửa ngày, hạng mục, tên, số lượng, đơn giá, thành tiền, ghi chú. Sửa được cả khoản từ Excel lẫn khoản tự thêm; tổng tháng, biểu đồ, lịch cập nhật ngay. Khoản đã sửa có chữ *đã sửa* màu vàng và tên in nghiêng. Bản sửa lưu trên thiết bị; nút **Hoàn tác** ngay sau khi lưu hoặc **Khôi phục số liệu gốc** để trả tháng về như ban đầu. Nhập lại Excel cho tháng đó cũng sẽ thay hết bản sửa. |
| **Đồng bộ & chia sẻ** | Chỉ hiện khi đã điền Firebase vào `config.js` (xem mục “Đưa lên mạng & nhiều người cùng xem”). Nút **Đồng bộ** trên thanh trên (có chấm xanh = đã kết nối, vàng nhấp nháy = đang kết nối, đỏ = mất kết nối) mở hộp thoại **Đồng bộ & chia sẻ**: trạng thái kết nối, tài khoản đang đăng nhập (Google), quyền **Có quyền sửa / Chỉ xem**, mã sổ, nút **Đăng nhập / Đăng xuất**, nút **Sao chép liên kết**. Người mở link mà chưa đăng nhập (hoặc không có trong danh sách sửa) thấy thanh **“Chế độ chỉ xem”** ngay dưới thanh trên: xem được mọi tháng, biểu đồ, xuất CSV; các nút thêm / sửa / xoá / nhập Excel bị ẩn. |

Ghi chú: chức năng xuất CSV vẫn còn trong trang (hàm `exportCSV()`), chỉ bỏ nút ở đầu trang; nếu cần dùng lại, mở bảng điều khiển trình duyệt (F12 → Console) và gõ `exportCSV()` để tải CSV của tháng đang xem.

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
- **Chưa điền Firebase** (mặc định): không có tài khoản, không đồng bộ giữa các thiết bị: máy tính và điện thoại là hai sổ riêng. Muốn chuyển số liệu sang máy khác thì nhập lại tệp Excel (hoặc bật Firebase để dùng chung một sổ).
- **Đã điền Firebase**: ngoài bản lưu trên máy, số liệu của sổ chung nằm trên **Firebase Firestore** (dự án của anh, thuộc dữ liệu của anh). Ai mở link cũng đọc được; chỉ tài khoản trong danh sách mới ghi được (xem mục dưới). Thiết bị vẫn giữ một bản sao trong localStorage: mất mạng vẫn xem được bản gần nhất, có mạng lại thì tự đồng bộ.
- Xoá dữ liệu trình duyệt (hoặc dùng tab ẩn danh) sẽ mất các tháng đã nhập và khoản thêm **nếu không dùng sổ chung** — dữ liệu gốc tháng 11 vẫn còn. Dùng sổ chung thì số liệu vẫn nằm trên Firestore, mở lại là thấy.
- Trình duyệt chặn localStorage (chế độ riêng tư) thì trang vẫn chạy, chỉ không nhớ được thay đổi sau khi đóng.

## Đưa lên mạng & nhiều người cùng xem

Trang tĩnh, không có máy chủ riêng. Muốn nhiều người cùng xem một sổ: tạo một dự án Firebase miễn phí làm nơi lưu sổ (Bước 1), lấy khoá dán vào `config.js` (Bước 2), dán quy tắc bảo mật và danh sách người được sửa (Bước 3), rồi tải trang lên một chỗ có link (Bước 4). Làm lần đầu khoảng 15 phút; **chưa làm cũng không sao** — trang vẫn chạy offline như cũ.

**Cần chuẩn bị:** một tài khoản Google (email của anh), một máy tính có trình duyệt. Không cần biết lập trình.

### Bước 1 — Tạo dự án Firebase (nơi lưu sổ chung)

1. Mở `https://console.firebase.google.com` → đăng nhập bằng tài khoản Google của anh → bấm **Add project / Tạo dự án**.
2. Đặt tên, ví dụ `vuon-sau-rieng` → **Continue**. Ở bước Google Analytics **tắt** (không cần) → **Create project** → đợi ~1 phút → **Continue**.
3. Trong dự án, vào **Build → Firestore Database → Create database**:
   - Chọn **Start in production mode** (chế độ sản xuất) → **Next**.
   - Chọn vị trí gần Việt Nam nhất, ví dụ `asia-southeast1` (Singapore) → **Enable**. (Vị trí không đổi được sau này.)
4. Vào **Build → Authentication → Get started → Sign-in method → Google → Enable**:
   - Chọn một **Project support email** (email của anh) → **Save**.
5. Vào **Authentication → Settings → Authorized domains**: thêm tên miền trang web anh sẽ dùng, ví dụ `abc.netlify.app` hoặc `ten.github.io` (tên miền `…web.app` của Firebase Hosting đã có sẵn trong danh sách). Thiếu bước này thì bấm Đăng nhập Google sẽ bị từ chối.

### Bước 2 — Lấy 4 khoá của dự án, dán vào `config.js`

1. Trong Firebase Console, bấm biểu tượng **⚙ (bánh răng) → Project settings** → cuộn xuống mục **Your apps** → bấm biểu tượng **`</>`** (Web) → đặt tên app, ví dụ `so-vuon` → **Register app**.
2. Firebase hiện đoạn mã có dạng `const firebaseConfig = { apiKey: "AIza…", authDomain: "…firebaseapp.com", projectId: "…", appId: "1:…:web:…" };`. Chỉ cần chép **4 giá trị** `apiKey`, `authDomain`, `projectId`, `appId` (bấm **Continue to console** để đóng phần còn lại).
3. Mở tệp `config.js` bằng **Notepad** (chuột phải → Open with → Notepad), điền 4 giá trị vào giữa hai dấu ngoặc kép:

   ```js
   window.SYNC_CONFIG = {
     firebase: {
       apiKey: "AIzaSy…",
       authDomain: "vuon-sau-rieng.firebaseapp.com",
       projectId: "vuon-sau-rieng",
       appId: "1:1234567890:web:abcdef123456"
     },
     ledgerId: "vuon-sau-rieng",
     editors: [ "ten.ban@gmail.com" ]
   };
   ```

   Nhớ giữ nguyên dấu phẩy, dấu ngoặc kép và dấu `;` ở cuối. Lưu tệp (Ctrl+S).
4. `ledgerId` là **tên sổ**: để `vuon-sau-rieng` như mặc định. Muốn có thêm sổ riêng (ví dụ vườn khác, mùa khác) thì đổi tên này ở cả `config.js` lẫn `firestore.rules` (hoặc tạo bản sao trang với `config.js` khác).

### Bước 3 — Dán quy tắc bảo mật và danh sách người được sửa

1. Mở tệp `firestore.rules` bằng Notepad, sửa dòng `'ten.ban@gmail.com'` thành **email Google của những người được thêm / sửa / xoá** (ký tự thường, mỗi email một dòng, giữ dấu nháy đơn và dấu phẩy; ví dụ `'huy.nguyen@gmail.com',` rồi dòng sau `'vo.chong@gmail.com'`).
2. Trong Firebase Console → **Firestore Database → tab Rules**: xoá nội dung cũ, dán toàn bộ nội dung tệp `firestore.rules` vừa sửa → **Publish**.
3. Mở `config.js`, điền **y hệt** các email đó vào `editors: [ "huy.nguyen@gmail.com", "vo.chong@gmail.com" ]` → lưu. (Hai nơi phải khớp: `config.js` quyết định nút nào hiện trên trang; `firestore.rules` là nơi máy chủ thật sự cho ghi hay không.)
4. Mở trang, bấm nút **Đồng bộ** → **Đăng nhập** bằng tài khoản chủ sổ:
   - Lần đầu nếu sổ chung còn trống mà máy anh đang có số liệu (các khoản đã sửa/thêm, tháng đã nhập), trang sẽ tự **đưa số liệu đó lên sổ chung** sau khi anh đăng nhập bằng tài khoản trong danh sách.
   - Nếu sổ chung đã có số liệu thì trang dùng số liệu trên sổ chung.
   - Sửa/thêm/xoá xong là **tự lưu lên sổ chung ngay**; hộp thoại Đồng bộ hiện trạng thái “Đã đồng bộ” (chấm xanh) và tên tài khoản kèm quyền “Có quyền sửa”.

### Bước 4 — Tải trang lên thành link

Chỉ cần **2 tệp `index.html` và `config.js`** (đặt cạnh nhau). Chọn một chỗ miễn phí:

1. **Netlify Drop** — vào `https://app.netlify.com/drop`, kéo thả thư mục chứa 2 tệp vào, có link dạng `https://…netlify.app` ngay. (Nhớ thêm tên miền `…netlify.app` vào **Authentication → Settings → Authorized domains** của Firebase — Bước 1, mục 5.)
2. **Firebase Hosting** — cùng dự án Firebase, dùng dòng lệnh `firebase init hosting` rồi `firebase deploy` (chọn thư mục chứa 2 tệp, chỉ một trang tĩnh); link dạng `https://vuon-sau-rieng.web.app` — tên miền này Firebase tự cho phép đăng nhập sẵn.
3. **GitHub Pages** — tạo kho chứa, đưa 2 tệp lên nhánh `main`, bật Pages trong Settings; nhớ thêm tên miền `…github.io` vào Authorized domains.
4. Hoặc gửi thẳng 2 tệp qua Zalo/Drive để mở bằng trình duyệt điện thoại (cách này chỉ lưu trên từng máy, không dùng được sổ chung nếu mở bằng `file://`).

Gửi link cho người thân: ai có link cũng **xem được** ngay; muốn sửa thì phải có email trong danh sách (Bước 3) và bấm **Đăng nhập**.

### Ai xem được, ai sửa được

| | Chưa đăng nhập / không có email trong danh sách | Email có trong `editors` + `firestore.rules` |
|---|---|---|
| Xem mọi tháng, biểu đồ, phân tích | ✔ (có thanh “Chế độ chỉ xem”) | ✔ |
| Thêm / sửa / xoá khoản, nhập Excel, xoá tháng, khôi phục gốc | ✘ (nút bị ẩn, máy chủ cũng từ chối) | ✔ |

- Ai đăng nhập Google cũng thấy **email của mình** trong hộp thoại Đồng bộ và biết mình đang ở quyền nào.
- Nếu một email trong `config.js` nhưng chưa thêm vào `firestore.rules`: nút sửa hiện ra nhưng khi lưu sẽ bị máy chủ từ chối → trang báo “chưa có quyền sửa” và giữ nguyên số liệu trên máy, quay về chế độ chỉ xem. Nói cách khác, muốn chặn ai thì xoá email khỏi **firestore.rules** (và nên xoá cả `config.js`).
- Muốn kín hơn — chỉ người đăng nhập mới xem được — sửa `allow read: if true;` trong `firestore.rules` thành `allow read: if isEditor();` rồi **Publish**; khi đó người thường mở link sẽ thấy sổ trống cho tới khi đăng nhập.
- Muốn thêm người sửa sau này: thêm email vào cả `firestore.rules` (Publish) và `config.js` (tải lại `config.js` lên chỗ hosting).
- Cả nhà đang mở trang: ai sửa một khoản thì người khác thấy tổng, biểu đồ, dòng đó đổi **ngay** (không cần tải lại).

### Khi có sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Không thấy nút **Đồng bộ** | `config.js` chưa nằm cạnh `index.html` (hoặc chưa tải lên cùng), hoặc chưa điền đủ `apiKey`, `projectId`, `appId`, hoặc `config.js` có lỗi cú pháp (thiếu dấu phẩy/ngoặc kép). Mở bằng `file://` (bấm đúp) vẫn thấy nút và đăng nhập được, nhưng chỗ hosting `file://` không nhận đăng nhập Google — sổ chung cần mở bằng link `http(s)://`. |
| Chấm đỏ / “Không kết nối được máy chủ” | Máy đang mất mạng, hoặc dữ liệu sai; trang vẫn xem được bản lưu trên máy. Có mạng lại trang tự thử kết nối lại; không thì tải lại trang. |
| Bấm Đăng nhập, cửa sổ Google không hiện | Trình duyệt chặn popup → trang tự chuyển sang chuyển hướng. Nếu vẫn lỗi: kiểm tra tên miền trang đã có trong **Authentication → Settings → Authorized domains** chưa, và **Google Sign-In** đã Enable chưa. |
| “chưa có quyền sửa” dù đã đăng nhập | Email đang đăng nhập không có trong danh sách `firestore.rules` (hoặc `config.js`), hoặc gõ sai chính tả, hoặc `Rules` chưa bấm **Publish**. |
| Firebase báo `permission-denied` khi ghi | Như trên — kiểm tra email trong `firestore.rules` và bấm **Publish**. |
| Mở link mà sổ trống trơn | Chưa có ai đẩy số liệu lên (đăng nhập bằng tài khoản chủ sổ trên máy có số liệu để đẩy lần đầu), hoặc `ledgerId` trong `config.js` khác tên sổ trong `firestore.rules`. |

> Firebase có gói **Spark (miễn phí)**: 1 GiB Firestore, 50.000 lượt đọc và 20.000 lượt ghi mỗi ngày — quá đủ cho một sổ chi tiêu gia đình. Không cần nhập thẻ.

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
- `src/style-*.css` — giao diện (base, hero, analysis, ledger, patch, sync)
- `src/app-i18n.js` — chữ của 3 ngôn ngữ (vi / en / zh)
- `src/xlsx-lite.js` — bộ đọc .xlsx chạy offline trong trình duyệt
- `src/app-core.js` — dữ liệu, tính toán, định dạng số, lưu trữ
- `src/app-ui.js` — vẽ các màn hình
- `src/app-import.js` — nhận dạng và phân tích bảng Excel
- `src/app-events.js` — các thao tác: đổi giao diện, ngôn ngữ, tháng, thêm/xoá, nhập, CSV, chặn sửa khi chỉ xem
- `src/app-sync.js` — đồng bộ Firebase (đăng nhập Google, nhận/gửi số liệu, chế độ chỉ xem)
- `data.json` — 63 khoản chi tháng 11; `extract.py` — đọc lại file Excel gốc để sinh `data.json`
- `test/` — các bài kiểm thử tự động (Playwright): `func2.py` (bản v2), `edge2.py` (màn hình nhỏ, file://, lỗi nhập tệp), `edit3.py` (sửa/xoá khoản), `sync4.py` (đồng bộ: chỉ xem, đăng nhập, đẩy lên, nhận cập nhật, từ chối quyền — dùng Firebase giả lập, không cần mạng); ngoài ra `config.js`, `firestore.rules`

Sau khi sửa, chạy `python build.py` (trong `_build/`) để tạo lại `index.html`.
Từ nay muốn thêm tháng mới thì không cần sửa code: mở trang → menu tháng → **Thêm tháng từ Excel** → chọn tệp tháng đó → lưu.

## Giới hạn hiện tại

- Chưa điền Firebase thì số liệu chỉ lưu cục bộ trên từng thiết bị, chưa đồng bộ, chưa có đăng nhập. Điền rồi thì cần mạng để đồng bộ; nơi lưu là dự án Firebase của anh (miễn phí trong hạn mức Spark).
- Ai có link cũng **xem** được sổ (đúng như yêu cầu “nhiều người cùng xem”); muốn người lạ không xem được thì đổi `allow read: if isEditor();` như nói ở trên.
- Hai người sửa cùng một tháng đúng cùng một lúc thì bản lưu sau thắng (cả tháng được ghi lại thành một tài liệu) — bình thường trong một nhà sẽ không gặp.
- Chỉ có 2 kiểu dữ liệu gốc: khoản tự thêm, xoá, sửa phải làm trong trang này (không sửa trực tiếp trên Firebase Console).
- Chỉ đọc `.xlsx` / `.xlsm`; không đọc `.xls` cũ, `.csv` hay Google Sheets trực tuyến.
- Bảng phẳng cần đủ 3 cột Ngày – Khoản chi – Số tiền và ngày hợp lệ.
