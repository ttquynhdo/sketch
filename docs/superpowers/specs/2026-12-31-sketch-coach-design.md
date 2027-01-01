# Bản thiết kế: ứng dụng vẽ theo để thư giãn, học sketch và học từ tiếng Anh

Ngày: 2026-12-31 · Trạng thái: đã duyệt · Bản 2 (thay hoàn toàn bản 1, vốn xoay quanh lộ trình "căn phòng một điểm tụ")

Mục nào ghi **(tôi quyết)** là lựa chọn của người viết thiết kế, chủ dự án chưa xác nhận riêng và có thể đổi.

## 1. Ý định và lý do

Chủ dự án là người mới học vẽ, có iPad và Apple Pencil. Họ muốn một ứng dụng mở trên iPad và vẽ ngay trên đó.

**Thứ tự ưu tiên, theo lời chủ dự án:**

1. **Giải tỏa căng thẳng.** Với họ, vẽ ra được một cái gì đó đã là giải tỏa. Động lực quan trọng hơn rèn tư duy; phần nguyên lý là tài liệu tham khảo, không bắt buộc.
2. **Học sketch dần dần.** Lúc đầu được dẫn từng nét, có nét đứt để tô theo; khi kỹ năng lên thì hướng dẫn mờ dần cho đến khi tự vẽ. Về lâu dài vẽ được cảnh thật và ý tưởng trong đầu.
3. **Học từ tiếng Anh qua hình.** Nhìn hình và vẽ hình thì biết món đó, bộ phận đó tiếng Anh gọi là gì.

Khi các mục tiêu va nhau, chọn cái làm buổi vẽ nhẹ nhàng hơn.

**Cách dùng họ mô tả:**

- Mở ứng dụng, nghĩ ra một món (nhà tầng, cái bàn, lọ hoa, người...), tìm, rồi vẽ theo.
- Hoặc nghĩ ra một cảnh ("mùa hè, có cầu, xe buýt, biển"), chọn một khung, rồi vẽ theo hoặc tự vẽ.

Khung thiết kế giảng dạy đã chốt là **4C/ID**.

## 2. Mục tiêu, ngoài phạm vi, điều phải tránh

**Mục tiêu của bản đầu**

- Mỗi buổi vẽ, dù chỉ vài phút, kết thúc bằng một bức tranh hoàn chỉnh của chính người học.
- Tìm được một món bằng tiếng Việt (có dấu hoặc không dấu) hoặc tiếng Anh và bắt đầu vẽ trong vài lần chạm.
- Thư viện khoảng 35 món và 4 khung cảnh.
- Cùng một món vẽ được ở bốn mức hỗ trợ, từ tô theo đến tự vẽ.
- Mỗi món và mỗi bộ phận có tên tiếng Việt và tiếng Anh, nghe được cách đọc.
- Cài được lên màn hình chính iPad, dùng được khi mất mạng.

**Ngoài phạm vi bản đầu**

- Sinh món mới bằng AI theo yêu cầu. Đây là bước kế tiếp đã thống nhất, nên định dạng dữ liệu phải chừa chỗ cho nó (mục 9).
- Lộ trình phối cảnh (căn phòng một điểm tụ, cảnh tính bằng hình học), đánh bóng, màu.
- Tự ghép khung cảnh từ đầu; bản đầu chỉ đổi món trong khung có sẵn.
- Bài kiểm tra từ vựng, ôn từ theo lịch.
- Tài khoản, đồng bộ giữa các máy, điện thoại, Android.

**Điều phải tránh (làm được mà vẫn coi là hỏng)**

- Có cảm giác như bài kiểm tra hay bài tập về nhà: điểm số, nhãn đúng sai, chuỗi ngày liên tục, bảng tiến độ đập vào mắt, câu hỏi bắt phải trả lời.
- Bắt đọc, bắt suy luận hay bắt học từ trước khi được vẽ.
- Khóa bài hoặc bắt vẽ lại. Ứng dụng chỉ gợi ý.
- Coi việc ở lại mãi mức tô theo là thất bại. Nếu người học thư giãn ở đó thì ứng dụng đang làm đúng việc.
- Chấm điểm trang vẽ tự do.
- Chép hình hoặc lời từ sách, trang web có bản quyền.
- Dạy sai từ tiếng Anh.

## 3. Ràng buộc

- Safari trên iPad, dạng PWA; vẽ bằng Apple Pencil, ngón tay cũng dùng được.
- Vùng vẽ không cuộn, không phóng to, không bật menu chọn chữ khi đang vẽ. Khi đang dùng bút, bàn tay tì lên màn hình không tạo nét.
- Dữ liệu lưu trên máy. Safari có thể xóa dữ liệu của trang lâu không mở, nên phải xuất và nhập lại được tranh và tiến độ bằng file. **(tôi quyết)**
- Giao diện và lời hướng dẫn bằng tiếng Anh Mỹ đơn giản, cỡ A2, giọng ấm (chủ dự án chốt ngày 2027-01-01). Nghĩa tiếng Việt đứng sau mỗi từ, tắt được trong Cài đặt. Tìm kiếm nhận cả hai tiếng. Những câu giao diện tiếng Việt trích trong tài liệu này là bản nháp cũ.
- Nút bấm và chỗ chạm tối thiểu 44x44 điểm.
- Chạy trên Vercel dưới tên miền con của `quynhdo.me`. Địa chỉ và cách đưa lên: mục "Releasing" trong `CLAUDE.md`.
- Chỉ kiểm được cảm giác bút, chống tì tay và ngưỡng đo nét trên iPad thật của chủ dự án, nên kế hoạch dựng phải có các điểm dừng để họ thử.

## 4. Các cách dựng đã cân nhắc

Câu hỏi: nét mẫu của "bất cứ món gì" lấy từ đâu?

1. **Thư viện soạn sẵn.** Mỗi món được soạn thành hình nét đơn giản, chia sẵn từng bước. Chạy không cần mạng, không tốn tiền, kiểm được từng món. Chỉ tìm được thứ có trong thư viện.
2. **Sinh theo yêu cầu bằng AI.** Gõ gì có nấy. Cần mạng, khóa API, tốn tiền mỗi lần, chất lượng hình và độ đúng của tên bộ phận không đều, chưa kiểm chứng.
3. **Kết hợp:** thư viện soạn sẵn trước, thêm AI sau cho món tìm không thấy.

**Chủ dự án chọn cách 3:** "dùng thư viện soạn sẵn trước, thêm AI sau". Bản đầu chỉ làm thư viện soạn sẵn.

Một cách khác đã bỏ: tính nét mẫu bằng hình học phối cảnh (lựa chọn của bản 1). Nó chỉ dựng được khối hộp, không vẽ được lọ hoa, cây, người, nên không còn hợp làm nền. Để dành cho lộ trình phối cảnh sau này.

## 5. 4C/ID áp vào ứng dụng

Cách ghép dưới đây theo lời chủ dự án: món đồ là đơn vị nhỏ nhất, cảnh là nhiệm vụ trọn vẹn.

| Thành phần 4C/ID | Trong ứng dụng |
|---|---|
| Learning tasks (nhiệm vụ trọn vẹn) | Vẽ một cảnh: chọn khung, vẽ theo hoặc tự vẽ |
| Part-task practice | Vẽ một món đồ từ thư viện; thêm vài bài luyện nét tùy chọn |
| Procedural information | Hướng dẫn ở đúng nét đang vẽ: nét đứt, chấm đầu cuối, tên bộ phận, câu "vì sao" |
| Supportive information | Bài đọc ngắn về nguyên lý, là tài liệu tham khảo |

Hỗ trợ mờ dần qua bốn mức (mục 6). Khung cảnh xếp từ đơn giản (ít món, không chồng nhau) đến phức tạp hơn.

## 6. Vẽ một món đồ

### Tìm và chọn

- Ô tìm kiếm nhận tiếng Việt có dấu, không dấu, và tiếng Anh. "lo hoa", "lọ hoa", "vase" đều ra cùng một món.
- Mỗi món có thể có vài tên gọi ("xe buýt", "xe bus", "bus").
- Duyệt được theo nhóm, để gặp món và từ mới mà không cần biết trước.
- Tìm không thấy thì ứng dụng nói rõ là chưa có và cho bấm "ghi vào danh sách mong muốn". Danh sách lưu trên máy, xuất được, để soạn thêm về sau và là đầu vào cho phần AI. **(tôi quyết)**

### Cách một món được soạn

Mỗi món có hai phần, để người học tập nhìn ra hình khối trước khi vẽ (chủ dự án chốt ngày 2027-01-01):

1. **Phác (sketch):** một đến ba bước chỉ có nét dựng mờ, là những hình lớn đơn giản nhìn thấy trong món đó (con mèo là hai hình bầu dục và hai hình tam giác). Mỗi hình có tên hai tiếng và một câu "vì sao" nói cách nhìn ra nó.
2. **Vẽ (draw):** nét chính, từ phần lớn đến chi tiết, dựa trên các hình khối ấy.

Mỗi bước có:

- một hoặc vài nét mẫu (thẳng hoặc cong);
- tên bộ phận đang vẽ bằng hai tiếng, ví dụ "cổ lọ · neck";
- một câu "vì sao" ngắn, mặc định thu gọn thành nút "Vì sao?".

### Bốn mức hỗ trợ

| Mức | Người học thấy gì |
|---|---|
| 1 · Tô theo | Nét đứt đầy đủ của bước hiện tại |
| 2 · Chấm gợi ý | Chỉ vài chấm: đầu, cuối, và chỗ nét đổi hướng |
| 3 · Xem rồi vẽ | Nét mẫu chạy một lần rồi biến mất, vẽ lại theo trí nhớ |
| 4 · Tự vẽ | Chỉ có hình nhỏ của món hoàn chỉnh ở góc; vẽ toàn bộ, không chia bước |

Bảng trên là phần vẽ. Phần phác cũng mờ dần theo cùng bốn mức:

| Mức | Phần phác |
|---|---|
| 1 | Ứng dụng chỉ từng hình khối, người học tô theo |
| 2 | Cả hình hiện mờ trên trang; người học tự khoanh những hình lớn mình thấy |
| 3 | Hình mẫu nhỏ ở góc; người học phác ra trang trống, giữa bốn góc đánh dấu chỗ của món |
| 4 | Như mức 3 nhưng không có bốn góc |

- Từ mức 2, người học phác bao nhiêu nét cũng được, không đo, không so. Bấm "Show shapes" thì hiện hình khối của bài, với lời nói rõ đó chỉ là một cách nhìn. Không muốn phác thì bấm "Start drawing" để đi thẳng sang phần vẽ; trong cảnh có "Skip all sketching" cho mọi món còn lại. **(tôi quyết)**
- Trong một cảnh, mức 1 đến 3 phác từng món ngay trước khi vẽ món đó; mức 4 phác cả cảnh một lần. **(tôi quyết)**
- Nét phác luôn nhạt, và biến mất khi vẽ xong như nét dựng. Riêng bức chỉ có nét phác thì giữ các nét đó làm tranh, để không ai mất bức đã vẽ.

- Người học tự chọn mức mỗi lần vẽ; ứng dụng nhớ mức dùng gần nhất. **(tôi quyết)**
- Ứng dụng đo ngầm nét của người học so với nét mẫu (lệch trung bình bao nhiêu, tính theo cỡ vùng vẽ) chỉ để biết khi nào nên gợi ý. Không hiện con số, nhãn, hay âm thanh báo sai. **(tôi quyết)**
- Sau vài bức gần đây vẽ khá khớp ở cùng một mức, cuối bài hiện một dòng nhẹ, kiểu "Lần tới thử bớt nét đứt nhé?". Bỏ qua được, không nhắc dồn dập. Ngưỡng cụ thể chỉnh sau khi thử trên iPad thật. **(tôi quyết)**
- Ai muốn xem nét của mình chồng lên nét mẫu thì bật trong cài đặt; mặc định tắt.

### Màn hình vẽ

```
┌──────────────────────────────────────────┐
│ ‹  Lọ hoa · vase 🔊          Bước 3/7  M1 │
├──────────────────────────────────────────┤
│                                          │
│                 ╭ ─ ╮                    │
│                 ┆   ┆     ← tô theo      │
│               ╭ ╯   ╰ ╮                  │
│                                          │
├──────────────────────────────────────────┤
│ cổ lọ · neck 🔊                          │
│ (Vì sao?)   [Hoàn tác] [Vẽ lại] [Tiếp →] │
└──────────────────────────────────────────┘
```

Vẽ xong bước cuối thì nét đứt và nét dựng biến mất, chỉ còn tranh của người học. Tranh tự lưu vào bộ sưu tập kèm tên hai tiếng. Không có bảng điểm.

## 7. Vẽ một cảnh

- Một **khung cảnh** gồm vài nét nền (đường chân trời, bờ biển, mặt đường) và vài **ô đặt món**, mỗi ô có vị trí, kích cỡ, và món mặc định.
- Người học chọn khung, có thể đổi món trong từng ô bằng món khác trong thư viện (đổi xe buýt thành xe đạp), rồi chọn **vẽ theo** hoặc **tự vẽ**.
  - Vẽ theo: lần lượt nét nền rồi từng món, theo mức hỗ trợ đang chọn.
  - Tự vẽ: chỉ có hình nhỏ của cảnh hoàn chỉnh ở góc.
- Món ở xa được đặt nhỏ hơn và cao hơn trên trang; đó là cách khung cảnh dạy ngầm về chiều sâu.
- Bản đầu, các ô trong một khung không chồng lên nhau, để không phải xử lý nét bị che. **(tôi quyết)**
- Mỗi món trong cảnh có nhãn tên nhỏ, theo cách hiện tên ở mục 3.

```
┌──────────────────────────────────────────┐
│ Mùa hè bên biển · summer by the sea      │
│        ☀ sun                             │
│  ─────────────────────────── chân trời   │
│   [ cây cầu · bridge ]      [ thuyền ]   │
│                                          │
│  [ cây dừa ]     [ xe buýt · bus ]       │
│  (chạm một ô để đổi món)                 │
│            [Vẽ theo]   [Tự vẽ]           │
└──────────────────────────────────────────┘
```

## 8. Nội dung bản đầu **(tôi quyết danh sách; chủ dự án đổi được)**

**Khoảng 35 món:**

| Nhóm | Món |
|---|---|
| Trong nhà | bàn, ghế, ghế bành, đèn cây, lọ hoa, cốc, đèn bàn, quyển sách, cửa sổ, cửa ra vào, giường, đồng hồ |
| Nhà cửa, công trình | nhà một tầng, nhà tầng, cây cầu, hàng rào, cột đèn, hải đăng |
| Xe cộ | xe buýt, ô tô, xe đạp, thuyền buồm, máy bay |
| Thiên nhiên | cây, cây dừa, bông hoa, núi, mây, mặt trời, sóng biển, tảng đá, bụi cỏ |
| Người và con vật | người đứng, người ngồi, mèo, chim, cá |

**4 khung cảnh:** Mùa hè bên biển · Góc đọc sách buổi tối · Con phố nhỏ · Đồng quê.

**Bài đọc tham khảo (6 bài, mỗi bài 2–3 phút, có hình minh họa vẽ mới, ghi nguồn):** nhìn mọi vật thành hình đơn giản · vẽ nhẹ trước, đậm sau · xa nhỏ gần to · đường chân trời · chồng lấp tạo chiều sâu · tiền cảnh, trung cảnh, hậu cảnh.

**Bài luyện nét tùy chọn:** nét thẳng nối hai chấm · đường cong · hình tròn và elip.

Bài đọc và luyện nét nằm ở lối phụ, không bao giờ là điều kiện hay được đánh dấu "nên làm tiếp".

**Rủi ro cần nói thẳng:** các món do người dựng soạn bằng cách viết tọa độ nét, không phải vẽ tay. Hình sẽ đơn giản, kiểu hình minh họa cho thiếu nhi; người và con vật là khó nhất. Vì vậy phải soạn trước một mẻ khoảng 5 món thuộc các nhóm khác nhau cho chủ dự án xem và vẽ thử, chốt phong cách rồi mới soạn phần còn lại. Cần một trang duyệt hiển thị mọi món theo từng bước để soát bằng mắt.

## 9. Tiếng Anh

- Mỗi món và mỗi bộ phận có tên tiếng Việt và tiếng Anh; chạm biểu tượng loa thì iPad đọc từ tiếng Anh bằng giọng có sẵn trên máy, không cần mạng.
- Bộ sưu tập tranh hiện tên hai tiếng dưới mỗi bức: một cuốn từ điển bằng hình do người học tự vẽ.
- Có nút tắt nghĩa tiếng Việt. Không có bài kiểm tra.
- Từ tiếng Anh phải được soát lại từng từ khi soạn; từ nào không chắc thì bỏ trống tên bộ phận thay vì đoán.

## 10. Trang vẽ tự do và bộ sưu tập

- Trang trắng, bút, tẩy, hoàn tác, vài cỡ nét. Không chấm điểm, không gợi ý.
- Bộ sưu tập giữ mọi bức đã vẽ (từ bài và tự do), xuất được ra ảnh.
- Màn hình mở đầu chỉ có hai lối, để khỏi phải quyết định nhiều trước khi được vẽ (chủ dự án chốt ngày 2027-01-01): "Pick for me" chọn sẵn một món và vào vẽ ngay; "I have an idea" dẫn tới ô tìm kiếm, ngay dưới là hình mọi món theo nhóm, cùng hai nút nhỏ cho cảnh và vẽ tự do. Lời chào là một câu rủ nhẹ, không phải mệnh lệnh. Bức vẽ dở gần nhất và lối vào bộ sưu tập nằm bên dưới, kín đáo hơn.

## 11. Nguồn tham khảo

Mỗi nguồn một trang ghi chú trong dự án: nó dạy gì, dùng cho phần nào, thông tin sách hoặc đường dẫn. Bài đọc trỏ về trang nguồn. Xem được trong ứng dụng.

| Nguồn | Dùng cho |
|---|---|
| Ed Emberley, *Make a World* và các sách vẽ từng bước cùng tác giả | Cách dựng món đồ từ vài hình đơn giản |
| Bert Dodson, *Keys to Drawing*; Betty Edwards, *Drawing on the Right Side of the Brain* | Bài đọc về cách nhìn |
| Drawabox (drawabox.com) | Bài luyện nét |
| Stephanie Bower, *Understanding Perspective*; Ernest Norling, *Perspective Made Easy*; Scott Robertson, *How to Draw* | Bài đọc về chiều sâu; lộ trình phối cảnh sau này |
| Wammes, Meade & Fernandes, nghiên cứu về "drawing effect" | Cơ sở cho việc học từ bằng cách vẽ |

Dự án chỉ lấy ý tưởng và trình tự kỹ năng; hình và lời đều làm mới. Không lưu file sách, không chép nguyên văn. Danh sách này được kể theo trí nhớ: người dựng phải đối chiếu với bản gốc khi viết từng bài và ghi rõ chỗ nào chưa đối chiếu được.

## 12. Cách dựng **(tôi quyết toàn bộ mục này)**

- Ứng dụng web tĩnh, không có máy chủ riêng: Vite + TypeScript. Dùng thư viện giao diện nhẹ hay không là việc của người dựng.
- Vẽ trên Canvas bằng Pointer Events, nhận lực nhấn của Apple Pencil; khi phát hiện bút thì bỏ qua chạm tay trong vùng vẽ.
- Mỗi món là một file dữ liệu: tên và các tên gọi khác bằng hai tiếng, nhóm, danh sách bước; mỗi bước có tên bộ phận, câu "vì sao", và các nét là đường thẳng hoặc cong trong một khung chuẩn hóa. Nhờ khung chuẩn hóa, cùng một món đặt được vào ô bất kỳ của một cảnh.
- Mỗi khung cảnh là một file: nét nền và các ô (vị trí, cỡ, món mặc định).
- Định dạng món không phụ thuộc vào ai soạn ra nó, và ứng dụng nạp được món mới lưu trên máy lúc đang chạy. Đây là chỗ chừa cho AI sau này.
- Đo nét: lấy mẫu nét mẫu và nét của người học thành các điểm rồi so khoảng cách, không phụ thuộc chiều vẽ.
- Tìm kiếm chạy trên máy, bỏ dấu tiếng Việt trước khi so.
- Đọc từ bằng chức năng đọc chữ có sẵn của trình duyệt.
- Tiến độ và tranh lưu trong IndexedDB; xuất, nhập bằng file. Dùng được khi mất mạng nhờ service worker.
- Kiểm thử tự động cho phần đo nét, tìm kiếm, và việc đặt món vào ô; mọi file món và cảnh phải qua một bước kiểm tra định dạng.

```
content/
  objects/      mỗi món một file
  scenes/       mỗi khung cảnh một file
  readings/     bài đọc (.md)
  drills/       bài luyện nét
  sources/      ghi chú nguồn (.md)
src/
  drawing/      vùng vẽ, nhập bút, nét
  guide/        bốn mức hỗ trợ, chạy từng bước
  scoring/      đo nét, gợi ý lên mức
  library/      tìm kiếm, duyệt nhóm, danh sách mong muốn
  scene/        khung cảnh, đổi món, ghép nét
  words/        tên hai tiếng, đọc từ
  free/         trang vẽ tự do, bộ sưu tập
  storage/      lưu, xuất, nhập
```

## 13. Để lại cho người dựng

- Dáng vẻ giao diện, màu sắc, chữ.
- Hình cụ thể của từng món (sau khi chủ dự án chốt phong cách qua mẻ đầu).
- Ngưỡng đo nét, cách làm mượt nét vẽ.
- Lời văn bài đọc và câu "vì sao".
- Định dạng file xuất, nhập.
