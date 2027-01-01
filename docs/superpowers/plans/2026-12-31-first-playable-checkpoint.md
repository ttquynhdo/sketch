# Điểm dừng: bản chạy được đầu tiên

Bản này có 6 món (lọ hoa, người đứng, xe buýt, cây cầu, cây dừa, mặt trời), 1 cảnh "Mùa hè bên biển", 4 mức hỗ trợ, vẽ tự do, bộ sưu tập và phần từ tiếng Anh. Mục đích của điểm dừng: bạn vẽ thử trên iPad thật, rồi mới soạn tiếp nội dung còn lại.

## 1. Mở trên iPad mà không đưa lên mạng

Máy tính và iPad dùng chung Wi-Fi nhà.

1. Trong thư mục `E:\projects\sketch`, chạy lần lượt:

   ```powershell
   npm run build
   ```

   ```powershell
   npm run preview -- --host
   ```

2. Lệnh thứ hai in ra một dòng `Network: http://192.168…`. Mở địa chỉ đó bằng Safari trên iPad. Nếu Windows hỏi về tường lửa, chỉ cho phép mạng riêng (Private).
3. Thử xong, bấm `Ctrl+C` để tắt. Khi lệnh còn chạy, mọi máy trong cùng Wi-Fi đều mở được ứng dụng, nhưng không thấy tranh của bạn, vì tranh nằm trên iPad.

Cách này chưa có https nên có giới hạn:

- Chưa cài lên màn hình chính để chạy ngoại tuyến được.
- "Lưu ảnh" có thể tải file về thay vì mở bảng chia sẻ.
- Safari có thể nhận ít điểm bút hơn, nét cong nhanh có thể hơi gãy. Chưa nên kết luận về độ mượt của nét ở bước này.
- Tranh vẽ thử nằm lại ở địa chỉ này, không tự chuyển sang bản chính thức. Bức nào thích thì bấm "Lưu ảnh".

## 2. Nhờ bạn thử

Cứ vẽ cho vui trước đã. Sau đó, nếu tiện, để ý giúp mấy điểm sau.

**Bút và tay**

- Tì tay lên giấy khi vẽ: có ra nét lạ không?
- Tì tay vào góc phải dưới: nút "Tiếp" có tự bấm không?
- Nhấn mạnh, nhấn nhẹ: nét đậm nhạt có vừa ý không?
- Nét có chạy kịp đầu bút không? Nhất là khi trang đã nhiều nét, và khi bấm "Hoàn tác".
- Nếu có người thuận tay trái vẽ thử: tay có che mất câu hướng dẫn không?

**Vẽ theo**

- Vẽ hộp xe buýt bằng bốn nét rời, vẽ vòng tròn bằng hai nét: ứng dụng có chờ bạn vẽ xong không? Có lúc nào nó chờ quá lâu không?
- Tô lại một nét hai lần: lần tô thứ hai hiện được tính cho nét kế tiếp. Điều này có gây khó chịu không?
- Sau mỗi bước, ứng dụng nghỉ 0,4 giây rồi sang bước mới. Có vội không?
- Ở mức "Xem rồi vẽ", nét mẫu chạy có nhanh quá không?
- Lời gợi ý thử mức khó hơn có đến đúng lúc không, hay quá sớm?
- Vẽ hết một cảnh mất bao lâu, và có mệt không?

**Khi bị ngắt quãng**

- Xoay iPad giữa chừng, chuyển sang ứng dụng khác, tắt hẳn Safari rồi mở lại: nét đã vẽ có còn đủ không?
- Các nút có vừa tầm tay, chữ có dễ đọc ở khoảng cách một cánh tay không?
- Nút loa đọc từ tiếng Anh có rõ không?

## 3. Câu hỏi về sở thích

1. Sáu món này có đúng kiểu hình bạn muốn vẽ không? Món nào cần sửa?
2. Trong cảnh biển: cây cầu đứng trên đường chân trời có ổn không? Xe buýt có cần một con đường bên dưới không?
3. Khi đổi món trong cảnh, kích thước có thể lạ (ví dụ người cao hơn xe buýt). Nên chỉ cho chọn những món hợp từng chỗ, hay cứ để tự do?
4. Trang đầu có nên đặt sẵn vài hình gợi ý cho lúc chưa nghĩ ra vẽ gì không?
5. Ở nét cuối cùng, nên tự kết thúc như hiện nay, hay để bạn bấm "Xong"?
6. Tẩy hiện xóa cả nét. Bạn có cần tẩy từng đoạn không?
7. Có muốn đổi bên cho các nút, hoặc dồn nút lên một hàng khi cầm dọc để giấy cao hơn không?
8. Chụm hai ngón để phóng to đang tắt để không bị kẹt khi vẽ. Có cần phóng to tranh trong bộ sưu tập không?
9. Từ tiếng Anh: cây cầu dùng "pillar", cây dừa dùng "leaf". Giữ từ thông dụng như vậy, hay dùng từ chính xác hơn như "pier", "frond"?

## 4. Hai việc cần bạn quyết

1. **Có đưa bản thử lên Vercel không?** Có https thì mới cài lên màn hình chính, chạy ngoại tuyến và thử đúng độ mượt của nét. Khi đó ai có địa chỉ cũng mở được ứng dụng, nhưng tranh vẫn chỉ nằm trên iPad của bạn. Chưa có gì được đưa lên.
2. **29 món và 3 cảnh còn lại có cần đổi không?** Danh sách ở mục 8 của [bản thiết kế](../specs/2026-12-31-sketch-coach-design.md).

## 5. Ghi cho kế hoạch thứ hai

- Nếu bộ nhớ máy lỗi đúng lúc bấm "Vẽ tiếp", trang hiện ra trắng mà không có lời báo. Tranh cũ vẫn còn, nhưng trông như mất. Nên sửa trước tiên.
- Nội dung còn lại, bài đọc, luyện nét, thư viện nguồn, xuất và nhập tiến độ.
- Nạp thêm món được lưu trên máy lúc đang chạy: nền cho phần AI sau này, thiết kế có nêu nhưng bản này chưa làm.
- Ảnh thu nhỏ cho bộ sưu tập, để không phải đọc mọi nét của mọi bức khi mở trang đầu.
- Trước khi làm xuất và nhập: gom phần giữ tranh vẽ dở đang viết hai lần ở `useDrawing.ts` và `useFreePage.ts`.
- Kho mã chưa có bản trên mạng. Lịch sử commit chứa email tác giả; cần quyết định trước khi công khai kho.
- Các con số chỉnh sau khi thử trên iPad:
  - `src/guide/target.ts`: vẽ bao nhiêu thì tính là xong nét.
  - `src/scoring/score.ts`: `MATCH_MAX`, `NEAR_MAX`, `CLOSE_GAP`, `GOOD_SHARE`, dùng cho lời gợi ý lên mức.
  - `src/screens/draw/useDrawing.ts`: `REST_MS`, quãng nghỉ giữa các bước.

## 6. Những quyết định tôi đã tự đưa ra

Bạn đổi được mọi điểm dưới đây.

| Quyết định | Vì sao | Nếu muốn đổi |
|---|---|---|
| "Hoàn tác" lấy lại đúng thao tác vừa rồi, kể cả "Tiếp" và "Vẽ lại bước này" | Lỡ tay không làm mất nét | Sửa nhỏ |
| Mỗi bức vẽ dở có chỗ lưu riêng; trang đầu hiện tối đa 3, bộ sưu tập hiện đủ | Không bức nào đè lên bức nào | Sửa nhỏ |
| Xóa một bức đã xong vẫn giữ phần đang vẽ tiếp từ bức đó | Mất tranh là điều tệ nhất | Sửa nhỏ |
| Vẽ tự do chỉ kết thúc khi bấm "Xong" | Bị ngắt giữa chừng vẫn vẽ tiếp được | Sửa nhỏ |
| Nét tính là xong theo độ dài, không xét đúng sai | Không chấm điểm, không chặn | Chỉnh vài con số |
| Dùng bút rồi thì ngón tay không ra nét nữa, bật lại trong Cài đặt | Tránh nét do tì tay | Sửa nhỏ |
| Đường chân trời và bờ biển là nét liền, không bị món nào cắt | Đổi món nào nền cũng không hở | Đặt lại vài vị trí |
| Khi vẽ cảnh không hiện số bước | "3/29" nghe như việc phải làm | Một dòng |
| Nút quay lại khi vẽ cảnh về màn chọn món | Giữ các món đã đổi | Một dòng |
| Tắt chụm phóng to trong toàn ứng dụng | Không bị kẹt khi đang phóng to | Làm thêm phần phóng to riêng |
| Có bản mới thì chờ lần mở sau | Không tải lại trang khi đang vẽ | Sửa nhỏ |
| Tranh và ảnh lưu gồm cả nét vẽ ngoài khung | Không cắt mất nét | Sửa nhỏ |
