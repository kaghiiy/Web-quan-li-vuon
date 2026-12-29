/* config.js — chỗ duy nhất cần sửa khi đưa trang lên mạng.
   Không điền gì (để trống) thì trang vẫn chạy bình thường: số liệu chỉ lưu trên thiết bị đang mở. */

window.FONTS_KIT = "";   /* Mã bộ chữ Adobe Fonts (Neue Haas Grotesk) — ví dụ: "abc1234" (lấy trong Web Project của Adobe Fonts). Để "" nếu không có. */

/* ----------------------------------------------------------------------------
   SỔ DÙNG CHUNG — đồng bộ qua Firebase (Firestore) + đăng nhập Google.
   Cách lấy các giá trị bên dưới: xem README.md — mục "Đưa lên mạng & nhiều người cùng xem".
   Chỉ cần dán 4 giá trị vào phần firebase bên dưới là trang tự chuyển sang chế độ sổ chung.
   Để apiKey: "" (như hiện tại) thì trang chạy offline như cũ.
---------------------------------------------------------------------------- */
window.SYNC_CONFIG = {
  firebase: {
    apiKey: "",                        /* ví dụ: "AIzaSyAPrxehj_rD43jEDDHASZ__5LbwpvHL_zM" — trong Firebase Console: ⚙ Project settings → General → Your apps → SDK setup */
    authDomain: "",                    /* ví dụ: "web-quan-li-vuon-9dyl6yp8y.firebaseapp.com" */
    projectId: "",                     /* ví dụ: "web-quan-li-vuon-9dyl6yp8y" */
    appId: ""                          /* ví dụ: "1:943080965773:web:3b8bfa94e75c145b3e84c4" */
  },

  /* Tên sổ (một dòng, không dấu, chỉ chữ/số/gạch). Mọi tệp trên cùng một Firebase project
     dùng chung tên này sẽ thấy cùng một sổ. Muốn tách sổ riêng (vườn khác, năm khác…) thì đổi tên. */
  ledgerId: "vuon-sau-rieng",

  /* Email Google được phép THÊM / SỬA / XOÁ khoản — trang dùng danh sách này để bật/tắt nút sửa.
     Người không có trong danh sách chỉ xem được.
     QUAN TRỌNG: đây chỉ là phần giao diện; chỗ thực sự chặn ghi là danh sách email trong firestore.rules.
     Hãy điền y hệt các email đó vào cả hai nơi. Để trống [] thì trang coi mọi tài khoản đã đăng nhập là được sửa,
     nhưng máy chủ vẫn từ chối nếu email không có trong firestore.rules. */
  editors: [
    /* "vhuy4213@gmail.com", 
    "vhuy42132@gmail.com", */
  ]
};
