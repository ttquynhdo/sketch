# Sketch App: First Playable — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một ứng dụng web chạy trên iPad, trong đó chủ dự án tìm một món, vẽ theo từng bước ở bốn mức hỗ trợ, vẽ một khung cảnh, vẽ tự do, và xem lại tranh; với 6 món và 1 khung cảnh đầu tiên để họ chốt phong cách.

**Architecture:** Ứng dụng tĩnh, không máy chủ. Phần lõi là các hàm thuần (hình học đường nét, đo nét, tìm kiếm, ghép cảnh, máy trạng thái của buổi vẽ) có kiểm thử; giao diện Preact mỏng bọc quanh một vùng vẽ Canvas dùng Pointer Events. Nội dung (món, cảnh) là các module TypeScript xuất ra dữ liệu thuần JSON, để sau này món do AI sinh nạp được cùng định dạng.

**Tech Stack:** Vite, TypeScript, Preact, Vitest (+ happy-dom, fake-indexeddb), idb-keyval, vite-plugin-pwa. Dùng bản mới nhất của mỗi thứ tại thời điểm dựng.

**Spec:** `docs/superpowers/specs/2026-12-31-sketch-coach-design.md` (tiếng Việt). Người thực hiện đọc cả hai.

**Phạm vi của kế hoạch này so với spec.** Spec mô tả cả bản đầu (35 món, 4 cảnh, bài đọc, luyện nét, thư viện nguồn, xuất/nhập). Kế hoạch này chỉ dựng **bản chạy được đầu tiên**: toàn bộ máy móc, cùng 6 món và 1 cảnh. Spec mục 8 yêu cầu chủ dự án chốt phong cách hình trên một mẻ nhỏ trước khi soạn phần còn lại, nên phần nội dung còn lại, bài đọc, luyện nét, thư viện nguồn và xuất/nhập thuộc **kế hoạch thứ hai**, viết sau điểm dừng ở Task 15.

## Global Constraints

- Giao diện và mọi chữ người dùng thấy bằng tiếng Việt, giọng ấm, ngắn.
- Không hiện điểm số, nhãn đúng/sai, phần trăm, chuỗi ngày, huy hiệu, màu cảnh báo, hay âm thanh báo sai ở bất cứ đâu. Việc đo nét chỉ chạy ngầm.
- Không khóa nội dung, không bắt vẽ lại, không bước nào bắt trả lời hay bắt đọc.
- Vùng vẽ: `touch-action: none`, không cuộn, không phóng to, không chọn chữ, không menu hệ thống.
- Mục tiêu chạm tối thiểu 44×44 điểm.
- Không gọi mạng lúc chạy; mọi thứ chạy được khi mất mạng.
- Hình và lời đều làm mới; không chép từ sách hay trang web.
- Từ tiếng Anh nào không chắc thì bỏ trống `part`, không đoán.
- **Không đưa lên Vercel hay bất kỳ nơi nào** trong kế hoạch này. Việc đó phải hỏi chủ dự án.
- Tọa độ: "không gian sân khấu" có chiều cao 1, chiều rộng `STAGE_ASPECT = 4/3`. Mọi nét của người học và nét mẫu được lưu và đo trong không gian này. Sân khấu được đặt vừa khít, căn giữa trong canvas ở cả hai chiều xoay.

## Review Focus

1. **Bàn tay tì lên màn hình khi đang dùng bút.** Không được tạo nét, không được chạm nhầm làm mất bước. → Task 9 (`PointerFilter`).
2. **Vẽ nét ngược chiều, hoặc vẽ hình khép kín bắt đầu từ điểm khác.** Phải được coi là khớp như vẽ xuôi. → Task 4.
3. **Gõ tìm kiếm không dấu, viết hoa, thừa khoảng trắng, có chữ "đ"; hoặc gõ thứ không có.** Phải tìm ra món đúng; không có thì hiện lời mời ghi vào danh sách mong muốn, không màn hình trống. → Task 5, Task 12.
4. **Đóng ứng dụng hoặc tải lại giữa chừng; hoặc bộ nhớ trình duyệt không dùng được.** Mở lại thì tiếp tục đúng chỗ; nếu không lưu được thì vẫn vẽ được, không sập. → Task 8, Task 10.
5. **Xoay iPad hoặc đổi cỡ cửa sổ giữa lúc vẽ.** Nét đã vẽ và nét mẫu vẫn nằm đúng chỗ so với nhau. → Task 9.

## File Structure

```
index.html
vite.config.ts
src/
  main.tsx                 khởi động, đăng ký service worker
  app.tsx                  bộ định tuyến theo hash, khung trang
  styles.css
  content/
    types.ts               kiểu dữ liệu món, cảnh, bước, nét
    shapes.ts              hàm trợ giúp soạn nét: line, curve, ellipse, arc
    validate.ts            kiểm tra định dạng món và cảnh
    index.ts               sổ đăng ký: mọi món, mọi cảnh
    objects/*.ts           mỗi món một file
    scenes/*.ts            mỗi cảnh một file
  geometry/path.ts         lấy mẫu đường, chấm gợi ý, đặt vào khung
  scoring/score.ts         độ lệch nét, xếp bậc, gợi ý lên mức
  library/search.ts        bỏ dấu, tìm kiếm
  scene/compose.ts         ghép cảnh thành chuỗi bước
  guide/session.ts         máy trạng thái của một buổi vẽ theo
  storage/db.ts            tranh, lượt vẽ, cài đặt, danh sách mong muốn
  drawing/
    input.ts               PointerFilter (chống tì tay)
    surface.ts             canvas, sự kiện bút, hệ tọa độ
    render.ts              vẽ nét, nét đứt, chấm, chạy mẫu
  words/speak.ts           đọc từ tiếng Anh
  screens/
    Home.tsx  Browse.tsx  Draw.tsx  SceneSetup.tsx
    Free.tsx  Gallery.tsx  Settings.tsx  Review.tsx
tests/                     song song với src/
```

---

### Task 1: Khung dự án

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/app.tsx`, `src/styles.css`, `src/screens/Home.tsx`, `.gitignore`
- Test: `tests/app.test.tsx`

**Interfaces:**
- Produces: `App` (component gốc); `navigate(path: string): void` và `useRoute(): string` trong `src/app.tsx`. Đường dẫn dạng hash: `#/`, `#/browse`, `#/draw/object/:id`, `#/scene/:id`, `#/draw/scene/:id`, `#/free`, `#/gallery`, `#/settings`, `#/review`.

- [ ] **Step 1:** `git init` trong `E:\projects\sketch`. Dựng mẫu Vite `preact-ts` vào thư mục gốc. Thư mục không trống: giữ nguyên `docs/` và `.claude/`. Cài thêm `vitest`, `happy-dom`, `@testing-library/preact`, `fake-indexeddb`, `idb-keyval`, `vite-plugin-pwa`. Thêm script `"test": "vitest run"`; cấu hình Vitest dùng môi trường `happy-dom`.
- [ ] **Step 2:** Viết kiểm thử thất bại trong `tests/app.test.tsx`:

```tsx
test('mở ứng dụng thấy hai lối vào và ô tìm kiếm', () => {
  render(<App />)
  expect(screen.getByRole('searchbox')).toBeTruthy()
  expect(screen.getByText('Vẽ một cảnh')).toBeTruthy()
  expect(screen.getByText('Vẽ tự do')).toBeTruthy()
})
```

- [ ] **Step 3:** Chạy `npm test`. Kỳ vọng: FAIL.
- [ ] **Step 4:** Viết `App` với bộ định tuyến hash và `Home` tối thiểu. Trong `index.html`: `lang="vi"`, viewport `width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no`, `apple-mobile-web-app-capable`. Trong `styles.css`: nền giấy ấm, chữ hệ thống, `-webkit-user-select: none`, `-webkit-touch-callout: none`, `overscroll-behavior: none` trên `body`.
- [ ] **Step 5:** `npm test` → PASS. `npm run build` → thành công.
- [ ] **Step 6:** Commit: `chore: scaffold app shell`.

---

### Task 2: Mô hình nội dung

**Files:**
- Create: `src/content/types.ts`, `src/content/shapes.ts`, `src/content/validate.ts`
- Test: `tests/content/shapes.test.ts`, `tests/content/validate.test.ts`

**Interfaces:**
- Produces:

```ts
// types.ts
export type Pt = { x: number; y: number }
export type Bi = { vi: string; en: string }
export type Stroke = { pts: Pt[]; smooth: boolean; construction?: boolean }
export type Step = { hint: string; part?: Bi; why?: string; strokes: Stroke[] }
export type CategoryId = 'home' | 'buildings' | 'vehicles' | 'nature' | 'living'
export const CATEGORY_NAMES: Record<CategoryId, Bi>
export type ObjectDef = {
  id: string; name: Bi; aliases: string[]; category: CategoryId
  aspect: number            // rộng / cao của khung món
  steps: Step[]             // tọa độ trong khung món: x, y thuộc [0, 1], gốc ở góc trên trái
}
export type Slot = { id: string; x: number; y: number; w: number; h: number; objectId: string } // đơn vị sân khấu
export type SceneDef = { id: string; name: Bi; background: Step[]; slots: Slot[] }               // background ở đơn vị sân khấu

// shapes.ts — đều trả về Stroke; tham số cuối tùy chọn { construction?: boolean }
export function line(a: [number, number], b: [number, number], o?): Stroke
export function poly(pts: [number, number][], o?): Stroke                       // gấp khúc, smooth: false
export function curve(pts: [number, number][], o?): Stroke                      // cong mượt qua các điểm, smooth: true
export function ellipse(cx: number, cy: number, rx: number, ry: number, o?): Stroke  // 13 điểm, khép kín, smooth: true
export function arc(cx, cy, rx, ry, fromDeg: number, toDeg: number, o?): Stroke      // smooth: true

// validate.ts
export function validateObject(o: ObjectDef): string[]   // danh sách lỗi; rỗng là hợp lệ
export function validateScene(s: SceneDef, hasObject: (id: string) => boolean): string[]
```

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Điểm cuối của `ellipse` phải bằng đúng điểm đầu (gán lại, không để sai số dấu phẩy động).

- [ ] **Step 1:** Viết kiểm thử thất bại:

```ts
test('ellipse khép kín và có 13 điểm', () => {
  const s = ellipse(0.5, 0.5, 0.2, 0.1)
  expect(s.pts).toHaveLength(13)
  expect(s.pts[0]).toEqual(s.pts[12])
  expect(s.smooth).toBe(true)
})
test('món hợp lệ không có lỗi', () => expect(validateObject(sample)).toEqual([]))
test('báo lỗi khi tọa độ ra ngoài khung', () => /* x: 1.2 */ expect(errs).toContainEqual(expect.stringContaining('ngoài khung')))
test('báo lỗi khi món có dưới 3 hoặc trên 12 bước', ...)
test('báo lỗi khi một bước không có nét, hoặc một nét có dưới 2 điểm', ...)
test('báo lỗi khi thiếu tên tiếng Việt hoặc tiếng Anh', ...)
test('báo lỗi khi món không còn nét nào sau khi bỏ nét dựng', ...)
test('validateScene báo lỗi khi ô trỏ tới món không tồn tại, và khi hai ô chồng nhau', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết ba file. `validateObject` cũng kiểm `id` chỉ gồm `a-z`, `0-9`, `-`; `aspect` trong (0.2, 5); `part` nếu có thì đủ cả `vi` và `en`. `validateScene` cũng kiểm mọi ô nằm trọn trong sân khấu (x từ 0 đến 4/3, y từ 0 đến 1).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: content model, shape helpers, validation`.

---

### Task 3: Hình học đường nét

**Files:**
- Create: `src/geometry/path.ts`
- Test: `tests/geometry/path.test.ts`

**Interfaces:**
- Consumes: `Pt`, `Stroke`, `Step` từ Task 2.
- Produces:

```ts
export const STAGE_ASPECT = 4 / 3
export type Frame = { x: number; y: number; w: number; h: number }      // đơn vị sân khấu
export function samplePath(s: Stroke, n: number): Pt[]   // n điểm cách đều theo độ dài; smooth → nội suy Catmull-Rom trước
export function pathLength(pts: Pt[]): number
export function isClosed(s: Stroke): boolean             // điểm đầu và cuối cách nhau < 1e-6
export function hintDots(s: Stroke): Pt[]                // chấm cho mức 2
export function fitFrame(aspect: number, box: Frame, align: 'center' | 'bottom'): Frame  // khung lớn nhất đúng tỉ lệ nằm trong box
export function placeSteps(steps: Step[], frame: Frame): Step[]  // đổi tọa độ khung món [0,1]² sang sân khấu
```

`hintDots`: nếu `pts.length <= 5` thì trả về chính `pts`; ngược lại trả về 5 điểm cách đều theo độ dài, gồm cả hai đầu. Với nét khép kín, bỏ điểm cuối trùng điểm đầu.

- [ ] **Step 1:** Viết kiểm thử thất bại:

```ts
test('samplePath trên đoạn thẳng cho điểm cách đều', () => {
  const p = samplePath(line([0, 0], [1, 0]), 5)
  expect(p.map(q => q.x)).toEqual([0, 0.25, 0.5, 0.75, 1])
})
test('samplePath trên ellipse nằm trên ellipse với sai số < 0.01', ...)
test('hintDots của đoạn thẳng là hai đầu', () => expect(hintDots(line([0,0],[1,1]))).toHaveLength(2))
test('hintDots của ellipse là 4 điểm, không lặp điểm đầu', ...)   // 5 điểm cách đều trừ điểm cuối trùng
test('fitFrame giữ tỉ lệ và căn đáy', () => {
  expect(fitFrame(0.5, { x: 0, y: 0, w: 1, h: 1 }, 'bottom')).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 })
})
test('placeSteps đổi (0,0) và (1,1) thành hai góc của frame, giữ nguyên hint, part, why', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `path.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: path sampling and frame placement`.

---

### Task 4: Đo nét

**Files:**
- Create: `src/scoring/score.ts`
- Test: `tests/scoring/score.test.ts`

**Interfaces:**
- Consumes: `samplePath`, `isClosed` từ Task 3.
- Produces:

```ts
export type Grade = 'match' | 'near' | 'off'
export const MATCH_MAX = 0.02      // đơn vị sân khấu; chỉnh sau khi thử trên iPad
export const NEAR_MAX = 0.05
export function strokeDeviation(user: Pt[], target: Stroke): number
export function grade(deviation: number): Grade
export type Attempt = { level: 1 | 2 | 3 | 4; total: number; ok: number; at: number }
export function shouldSuggestLevelUp(attempts: Attempt[], level: 1 | 2 | 3 | 4, attemptsSinceDismiss: number): boolean
```

`strokeDeviation`: lấy 32 điểm cách đều trên mỗi đường, trả về trung bình khoảng cách giữa các cặp điểm cùng thứ tự; lấy giá trị nhỏ hơn giữa xuôi và ngược chiều. Nếu đích khép kín, thử thêm mọi phép xoay vòng điểm bắt đầu (32 vị trí × 2 chiều) và lấy nhỏ nhất.

`shouldSuggestLevelUp`: đúng khi `level < 4`, `attemptsSinceDismiss >= 3`, và 3 lượt gần nhất ở đúng `level` đó đều có `total > 0` và `ok / total >= 0.8`.

- [ ] **Step 1:** Viết kiểm thử thất bại:

```ts
test('vẽ đúng trên nét mẫu thì độ lệch gần 0', () => expect(strokeDeviation(samplePath(t, 20), t)).toBeLessThan(0.001))
test('vẽ ngược chiều vẫn khớp', () => expect(strokeDeviation(samplePath(t, 20).reverse(), t)).toBeLessThan(0.001))
test('vòng tròn bắt đầu từ điểm khác vẫn khớp', ...)          // xoay mảng điểm nửa vòng → < 0.01
test('nét song song cách 0.03 cho độ lệch khoảng 0.03 và bậc near', ...)
test('grade theo ngưỡng', () => { expect(grade(0.02)).toBe('match'); expect(grade(0.05)).toBe('near'); expect(grade(0.051)).toBe('off') })
test('gợi ý lên mức sau ba lượt khá ở cùng mức', ...)
test('không gợi ý khi một trong ba lượt dưới 80%, khi đang ở mức 4, khi mới bỏ qua gợi ý, khi chưa đủ ba lượt', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `score.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: stroke scoring and level-up suggestion`.

---

### Task 5: Tìm kiếm

**Files:**
- Create: `src/library/search.ts`
- Test: `tests/library/search.test.ts`

**Interfaces:**
- Consumes: `ObjectDef`.
- Produces:

```ts
export function normalize(s: string): string                    // chữ thường, bỏ dấu, đ→d, gộp và cắt khoảng trắng
export function search(query: string, objects: ObjectDef[]): ObjectDef[]
```

Xếp hạng trên `name.vi`, `name.en` và `aliases` sau khi `normalize`: trùng hoàn toàn, rồi bắt đầu bằng, rồi một từ trong tên bắt đầu bằng, rồi chứa. Cùng hạng thì theo `name.vi`. Truy vấn rỗng sau khi chuẩn hóa trả về `[]`.

- [ ] **Step 1:** Viết kiểm thử thất bại:

```ts
test('normalize', () => {
  expect(normalize('  Lọ   HOA ')).toBe('lo hoa')
  expect(normalize('Đèn bàn')).toBe('den ban')
})
test.each(['lọ hoa', 'lo hoa', 'LO HOA', 'vase', 'Vas'])('tìm "%s" ra lọ hoa', q => expect(search(q, objs)[0].id).toBe('vase'))
test('tìm theo tên gọi khác', () => expect(search('xe bus', objs)[0].id).toBe('bus'))
test('trùng hoàn toàn đứng trước chứa', ...)     // "cây" → cây trước cây dừa, cây cầu
test('truy vấn rỗng hoặc toàn khoảng trắng trả về mảng rỗng', ...)
test('không có kết quả trả về mảng rỗng, không ném lỗi', () => expect(search('khủng long', objs)).toEqual([]))
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `search.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: diacritic-insensitive search`.

---

### Task 6: Ghép cảnh

**Files:**
- Create: `src/scene/compose.ts`
- Test: `tests/scene/compose.test.ts`

**Interfaces:**
- Consumes: `fitFrame`, `placeSteps`, `STAGE_ASPECT` từ Task 3; kiểu từ Task 2.
- Produces:

```ts
export type GuideStep = Step & { owner?: Bi }       // owner: món mà bước này thuộc về (trong một cảnh)
export function objectGuide(obj: ObjectDef): GuideStep[]
export function sceneGuide(scene: SceneDef, overrides: Record<string, string>, getObject: (id: string) => ObjectDef | undefined): GuideStep[]
```

`objectGuide`: đặt món vào giữa sân khấu, chừa lề 10% mỗi phía (`fitFrame(obj.aspect, {x: 0.1*STAGE_ASPECT, y: 0.1, w: 0.8*STAGE_ASPECT, h: 0.8}, 'center')`).

`sceneGuide`: các bước nền trước; sau đó từng ô theo thứ tự trong `slots`, món lấy từ `overrides[slot.id] ?? slot.objectId`, đặt bằng `fitFrame(obj.aspect, slot, 'bottom')`, mỗi bước gắn `owner = obj.name`. Ô trỏ tới món không tồn tại thì bỏ qua ô đó.

- [ ] **Step 1:** Viết kiểm thử thất bại:

```ts
test('objectGuide giữ số bước và nằm trọn trong sân khấu', ...)
test('sceneGuide: nền trước, rồi các ô theo thứ tự', ...)       // kiểm thứ tự owner
test('sceneGuide dùng món thay thế khi có override', ...)
test('món trong ô nằm trọn trong ô và chạm đáy ô', ...)
test('ô trỏ tới món không tồn tại bị bỏ qua, không ném lỗi', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `compose.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: compose object and scene guides`.

---

### Task 7: Máy trạng thái của buổi vẽ

**Files:**
- Create: `src/guide/session.ts`
- Test: `tests/guide/session.test.ts`

**Interfaces:**
- Consumes: `GuideStep` (Task 6), `strokeDeviation`, `grade`, `Grade` (Task 4), `pathLength` (Task 3).
- Produces (mọi hàm đều thuần, trả về trạng thái mới):

```ts
export type Level = 1 | 2 | 3 | 4
export const MIN_STROKE = 0.01                     // nét ngắn hơn thế này bị bỏ qua
export type DrawnStroke = { pts: Pt[]; width: number; stepIndex: number; strokeIndex: number; grade: Grade | null }
export type Session = { steps: GuideStep[]; level: Level; stepIndex: number; strokeIndex: number; drawn: DrawnStroke[]; done: boolean }
export function createSession(steps: GuideStep[], level: Level): Session
export function currentTarget(s: Session): Stroke | null   // null ở mức 4 hoặc khi đã xong
export function submitStroke(s: Session, pts: Pt[], width?: number): Session   // width mặc định 1
export function isConstruction(s: Session, d: DrawnStroke): boolean            // nét này vẽ theo một nét dựng
export function skipStep(s: Session): Session               // nút "Tiếp"
export function undo(s: Session): Session                   // nút "Hoàn tác"
export function restartStep(s: Session): Session            // nút "Vẽ lại"
export function finish(s: Session): Session                 // nút "Xong" ở mức 4
export function summary(s: Session): { total: number; ok: number }
```

Luật:
- `submitStroke` ở mức 1–3: bỏ qua nét có `pathLength < MIN_STROKE`; ngược lại chấm nét so với `currentTarget`, ghi vào `drawn`, chuyển sang nét kế trong bước; hết nét của bước thì sang bước kế; hết bước thì `done = true`. **Bậc `off` vẫn được ghi nhận và vẫn đi tiếp**, không bao giờ chặn.
- `submitStroke` ở mức 4: ghi nét với `grade: null`, `stepIndex: -1`; không tự kết thúc.
- `undo`: bỏ nét cuối trong `drawn` và đưa con trỏ về đúng vị trí của nét đó; `done` về `false`. Không có gì để bỏ thì trả về nguyên trạng.
- `restartStep`: bỏ mọi nét của bước hiện tại, con trỏ về nét đầu của bước.
- `skipStep`: sang bước kế mà không ghi nét; ở bước cuối thì `done = true`.
- `summary`: `total` là số nét có `grade !== null`, `ok` là số nét `match` hoặc `near`.

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Thêm `export function setLevel(s: Session, level: Level): Session`: chỉ đổi `level`, giữ nguyên nét đã vẽ và con trỏ.
- `undo` một nét có `stepIndex: -1` (vẽ ở mức 4) chỉ bỏ nét, không dời con trỏ.
- `restartStep` khi bước hiện tại chưa có nét nào: lùi về bước của nét có hướng dẫn được vẽ gần nhất và vẽ lại bước đó (vì vẽ xong là con trỏ đã tự sang bước kế). Chưa có nét nào thì trả về nguyên trạng.
- Mỗi luật thêm ở đây có một kiểm thử.

- [ ] **Step 1:** Viết kiểm thử thất bại, mỗi luật trên một kiểm thử, thêm:

```ts
test('một chấm lỡ tay không tiêu mất bước', () => {
  const s = submitStroke(createSession(steps, 1), [{ x: 0.5, y: 0.5 }, { x: 0.501, y: 0.5 }])
  expect(s.drawn).toHaveLength(0); expect(s.strokeIndex).toBe(0)
})
test('nét lệch hẳn vẫn đi tiếp', ...)
test('hoàn tác sau khi đã xong đưa về bước cuối', ...)
test('Session chuyển qua JSON rồi quay lại vẫn dùng tiếp được', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `session.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: guided drawing session state machine`.

---

### Task 8: Lưu trữ

**Files:**
- Create: `src/storage/db.ts`
- Test: `tests/storage/db.test.ts`

**Interfaces:**
- Consumes: `Session`, `Level`, `Attempt`, `Bi`, `Pt`.
- Produces:

```ts
export type Drawing = {
  id: string; kind: 'object' | 'scene' | 'free'; refId?: string; name?: Bi
  strokes: { pts: Pt[]; width: number }[]; level?: Level; createdAt: number
}
export type Settings = { level: Level; english: boolean; compareOverlay: boolean; attemptsSinceDismiss: number }
export const DEFAULT_SETTINGS: Settings   // { level: 1, english: true, compareOverlay: false, attemptsSinceDismiss: 3 }
export type InProgress = { route: string; session: Session; overrides?: Record<string, string> }
export const db: {
  saveDrawing(d: Drawing): Promise<void>;  listDrawings(): Promise<Drawing[]>     // mới nhất trước
  deleteDrawing(id: string): Promise<void>
  addAttempt(a: Attempt): Promise<void>;   listAttempts(): Promise<Attempt[]>
  getSettings(): Promise<Settings>;        setSettings(p: Partial<Settings>): Promise<void>
  getWishlist(): Promise<string[]>;        addWish(text: string): Promise<void>   // cắt khoảng trắng, không thêm trùng
  getInProgress(): Promise<InProgress | null>; setInProgress(p: InProgress | null): Promise<void>
}
```

Mọi hàm bắt lỗi của IndexedDB: đọc thất bại trả về giá trị mặc định (`[]`, `DEFAULT_SETTINGS`, `null`); ghi thất bại thì không ném ra ngoài.

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Thêm `removeWish(text: string): Promise<void>` (màn hình cài đặt ở Task 13 cần).
- `idb-keyval` giữ sẵn kết nối, nên kiểm thử "IndexedDB hỏng" phải nạp lại module (`vi.resetModules()`) để thật sự đi vào nhánh lỗi.
- Các thao tác đọc rồi ghi (`setSettings`, `addAttempt`, `addWish`, `saveDrawing`) phải nguyên tử (`update` của `idb-keyval` hoặc khóa riêng cho mỗi mục), để hai lệnh gọi liền nhau không ghi đè nhau; có kiểm thử với `Promise.all`.

- [ ] **Step 1:** Viết kiểm thử thất bại với `fake-indexeddb/auto`: lưu rồi liệt kê tranh theo thứ tự mới nhất trước; cài đặt mặc định khi chưa có gì; `setSettings` gộp từng phần; `addWish('  khủng long ')` hai lần chỉ cho một mục `'khủng long'`; `setInProgress` rồi `getInProgress` trả lại đúng; và:

```ts
test('khi IndexedDB hỏng thì đọc trả về mặc định và ghi không ném lỗi', async () => {
  vi.stubGlobal('indexedDB', undefined)
  expect(await db.listDrawings()).toEqual([])
  expect(await db.getSettings()).toEqual(DEFAULT_SETTINGS)
  await expect(db.saveDrawing(sample)).resolves.toBeUndefined()
})
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `db.ts` bằng `idb-keyval`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: local storage for drawings, attempts, settings`.

---

### Task 9: Vùng vẽ

**Files:**
- Create: `src/drawing/input.ts`, `src/drawing/surface.ts`, `src/drawing/render.ts`
- Test: `tests/drawing/input.test.ts`, `tests/drawing/surface.test.ts`

**Interfaces:**
- Consumes: `Pt`, `Stroke`, `STAGE_ASPECT`, `samplePath`, `hintDots`.
- Produces:

```ts
// input.ts
export class PointerFilter {
  down(e: { pointerId: number; pointerType: string }): boolean   // true: bắt đầu một nét
  owns(pointerId: number): boolean
  up(pointerId: number): void
}
// surface.ts
export function stageRect(canvasW: number, canvasH: number): { x: number; y: number; scale: number } // sân khấu vừa khít, căn giữa
export function toStage(px: number, py: number, r: ReturnType<typeof stageRect>): Pt
export function toCanvas(p: Pt, r: ReturnType<typeof stageRect>): { x: number; y: number }
export type Surface = { redraw(): void; destroy(): void }
export function createSurface(canvas: HTMLCanvasElement, o: {
  onStroke(pts: Pt[], width: number): void
  paint(ctx: CanvasRenderingContext2D, r: ReturnType<typeof stageRect>, live: Pt[] | null): void
  tool?: () => { width: number; eraser: boolean }
}): Surface
// render.ts — mọi hàm nhận (ctx, r, ...) và vẽ trong tọa độ sân khấu
export function drawUserStroke(ctx, r, pts: Pt[], width: number): void
export function drawDashed(ctx, r, s: Stroke): void          // nét đứt của mức 1
export function drawDots(ctx, r, dots: Pt[]): void           // chấm của mức 2
export function drawGhost(ctx, r, s: Stroke, progress: number): void   // chạy mẫu của mức 3, progress 0..1
export function drawThumbnail(ctx, steps: Step[], box: { x: number; y: number; w: number; h: number }): void  // bỏ nét dựng
```

Luật của `PointerFilter`: một lúc chỉ một con trỏ được vẽ. Khi đã thấy `pointerType === 'pen'` lần nào thì từ đó `down` của `touch` trả về `false`. `mouse` luôn được nhận (để thử trên máy tính). Khi đang có một con trỏ vẽ, `down` của con trỏ khác trả về `false`.

`createSurface`: gọi `setPointerCapture`; dùng `getCoalescedEvents()` khi có; độ dày nét nhân với lực nhấn khi `pointerType === 'pen'` (0.5 + lực nhấn); chặn `touchstart`, `gesturestart`, `contextmenu`, `selectstart` trên canvas; theo dõi đổi cỡ bằng `ResizeObserver`, tính lại `stageRect` theo `devicePixelRatio` rồi gọi `paint`. Nét đang vẽ được truyền vào `paint` qua `live`.

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- **Bút được ưu tiên hơn tay.** Khi một `touch` đang vẽ mà `pen` chạm xuống, `down` của `pen` trả về `true`, giành quyền vẽ, và nét của tay bị bỏ. Lý do: lòng bàn tay thường chạm trước đầu bút. Có kiểm thử.
- Việc "đã thấy bút" được nhớ giữa các màn hình: `new PointerFilter(penSeen = false)` và thuộc tính đọc `penSeen`; `surface.ts` giữ cờ này ở mức module và trong `localStorage` (bọc try/catch).
- `pointercancel` bỏ nét đang vẽ, không gọi `onStroke`.
- `onStroke` nhận một `width` cho cả nét: độ dày của công cụ nhân với trung bình (0.5 + lực nhấn) khi dùng bút.
- Khi `tool().eraser` là true, surface vẫn báo các điểm qua `onStroke`; bên gọi tự quyết xóa nét nào.
- `drawThumbnail` nhận các bước ở tọa độ sân khấu (đầu ra của `objectGuide` / `sceneGuide`); `box` tính bằng điểm ảnh của ctx, hình vừa khít và căn giữa. Có tham số cuối tùy chọn `{ showConstruction?: boolean }`, mặc định false.

- [ ] **Step 1:** Viết kiểm thử thất bại:

```ts
test('chưa thấy bút thì ngón tay vẽ được', () => expect(new PointerFilter().down({ pointerId: 1, pointerType: 'touch' })).toBe(true))
test('đã thấy bút thì chạm tay bị bỏ qua, kể cả sau khi nhấc bút', () => {
  const f = new PointerFilter()
  f.down({ pointerId: 1, pointerType: 'pen' }); f.up(1)
  expect(f.down({ pointerId: 2, pointerType: 'touch' })).toBe(false)
})
test('đang vẽ thì con trỏ thứ hai bị bỏ qua', ...)
test('stageRect trên canvas ngang 1024×768 và dọc 768×1024 đều giữ tỉ lệ 4/3 và căn giữa', ...)
test('một điểm sân khấu đổi sang canvas rồi đổi lại vẫn như cũ, ở cả hai chiều xoay', () => {
  for (const [w, h] of [[1024, 768], [768, 1024]]) {
    const r = stageRect(w, h); const p = { x: 0.9, y: 0.3 }; const c = toCanvas(p, r)
    expect(toStage(c.x, c.y, r).x).toBeCloseTo(0.9); expect(toStage(c.x, c.y, r).y).toBeCloseTo(0.3)
  }
})
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết ba file.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Kiểm bằng tay: tạm gắn một canvas vào `#/free`, chạy `npm run dev`, mở trong trình duyệt, vẽ vài nét bằng chuột, đổi cỡ cửa sổ từ ngang sang dọc. Kỳ vọng: nét mượt, không biến mất, giữ đúng hình sau khi đổi cỡ.
- [ ] **Step 6:** Commit: `feat: drawing surface with palm rejection`.

---

### Task 10: Màn hình vẽ theo

**Files:**
- Create: `src/screens/Draw.tsx`, `src/words/speak.ts`
- Modify: `src/app.tsx`
- Test: `tests/screens/Draw.test.tsx`, `tests/words/speak.test.ts`

**Interfaces:**
- Consumes: mọi thứ từ Task 3, 4, 6, 7, 8, 9; `getObject`, `getScene` từ `src/content/index.ts` (Task 11; trong task này dùng một món giả trong kiểm thử).
- Produces:

```ts
// speak.ts
export function canSpeak(): boolean
export function speak(text: string): void     // en-US; hủy lần đọc đang dở trước khi đọc
// Draw.tsx
export function Draw(props: { kind: 'object' | 'scene'; id: string; level?: Level; overrides?: Record<string, string> }): JSX.Element
```

Đường dẫn mang hai tham số tùy chọn, bộ định tuyến đọc và truyền vào `Draw`: `?l=4` cho `level` (không có thì lấy `settings.level`), và `?o=sun:vase,bus:bridge` cho `overrides` (cặp `idÔ:idMón`, cách nhau bằng dấu phẩy).

Hành vi của `Draw`:
- Thanh trên: nút quay lại; tên hai tiếng của món hoặc cảnh, có nút loa; "Bước 3/7"; nút chọn mức mở ra bốn lựa chọn mang tên **Tô theo**, **Chấm gợi ý**, **Xem rồi vẽ**, **Tự vẽ**.
- Vùng vẽ chiếm phần còn lại. Thanh dưới: `hint` của bước; tên bộ phận hai tiếng kèm nút loa; nút nhỏ **Vì sao?** bật tắt câu `why` (ẩn nếu bước không có `why`); **Hoàn tác**, **Vẽ lại**, **Tiếp**.
- Mức 1 vẽ `drawDashed` cho nét đích; mức 2 vẽ `drawDots(hintDots(...))`; mức 3 chạy `drawGhost` một lần trong 900 ms rồi ẩn, có nút **Xem lại**; mức 4 chỉ có `drawThumbnail` ở góc trên phải và nút **Xong** thay cho **Tiếp**.
- Nét dựng của người học vẽ mờ hơn nét chính.
- Hết nét của một bước thì tự sang bước kế sau 400 ms. **(lựa chọn của kế hoạch: ít chạm hơn; `sketch-ux-reviewer` soát lại ở Task 15)**
- Khi `done`: ẩn mọi nét mẫu và nét dựng, chỉ còn tranh; lưu `Drawing` chỉ gồm các nét không phải nét dựng (`isConstruction` sai); nếu `summary().total > 0` thì `addAttempt` và tăng `attemptsSinceDismiss`; xóa `InProgress`. Hiện tên hai tiếng, nút **Vẽ lại món này**, **Về trang đầu**. Nếu `shouldSuggestLevelUp` đúng, thêm một dòng "Lần tới thử bớt nét đứt nhé?" với **Ừ, thử xem** (tăng `settings.level`) và **Để sau** (đặt `attemptsSinceDismiss = 0`).
- Sau mỗi thay đổi trạng thái, `setInProgress`. Khi mở `Draw` mà có `InProgress` trùng đường dẫn thì tiếp tục từ đó.
- Khi `settings.english === false`: ẩn mọi chữ tiếng Anh và nút loa. Khi `canSpeak()` sai: ẩn nút loa.
- Khi `settings.compareOverlay === true` và mức 1–3: sau mỗi nét, vẽ mờ nét mẫu của nét vừa xong.
- Không ở đâu hiện `grade`, `summary`, hay con số nào ngoài "Bước n/m".

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Task này chạy **sau** Task 11, nên `src/content/index.ts` và nội dung thật đã có.
- Trạng thái buổi vẽ đi tiếp ngay khi nhấc bút; 400 ms chỉ là độ trễ trước khi hướng dẫn của bước mới **hiện ra**. Nét vẽ trong lúc chờ vẫn được nhận cho bước mới. Bấm **Tiếp** trong lúc chờ chỉ làm hướng dẫn hiện ngay, không bỏ qua bước mới.
- Đổi mức bằng nút chọn mức: gọi `setLevel` (giữ nét đã vẽ) và lưu vào `settings.level`. Tham số `?l=` không làm đổi cài đặt đã lưu.
- Chỉ gọi `setInProgress` khi đã có ít nhất một nét, để việc mở thử một món không xóa mất bức đang vẽ dở. So đường dẫn gồm cả tham số.
- Khi vẽ cảnh, thanh dưới hiện tên món đang vẽ (`owner`) bằng hai tiếng.
- Id không tồn tại: hiện một câu nhẹ và nút về trang đầu.

- [ ] **Step 1:** Viết kiểm thử thất bại:

```tsx
test('hiện tên hai tiếng, bước, và gợi ý của bước đầu', ...)
test('câu "vì sao" ẩn cho đến khi bấm', ...)
test('tắt tiếng Anh thì không còn chữ tiếng Anh và nút loa', ...)
test('không hiện bậc hay điểm ở bất cứ đâu', () => expect(container.textContent).not.toMatch(/%|match|near|off|điểm/i))
test('mở lại giữa chừng thì tiếp tục đúng bước', ...)          // đặt InProgress trước khi render
test('speak không ném lỗi khi trình duyệt không có speechSynthesis', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết `speak.ts`, `Draw.tsx`, nối đường dẫn `#/draw/object/:id` và `#/draw/scene/:id`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Kiểm bằng tay với `npm run dev` và một món giả: vẽ hết một món ở từng mức 1, 2, 3, 4; thử Hoàn tác, Vẽ lại, Tiếp; tải lại trang giữa chừng. Kỳ vọng: đúng như mô tả hành vi ở trên.
- [ ] **Step 6:** Commit: `feat: guided drawing screen with four support levels`.

---

### Task 11: Mẻ nội dung đầu tiên

**Files:**
- Create: `src/content/objects/{vase,person-standing,bus,bridge,palm-tree,sun}.ts`, `src/content/scenes/summer-sea.ts`, `src/content/index.ts`, `src/screens/Review.tsx`
- Test: `tests/content/all.test.ts`

**Interfaces:**
- Consumes: Task 2 (`shapes`, `validate`), Task 9 (`drawThumbnail`).
- Produces: `allObjects: ObjectDef[]`, `allScenes: SceneDef[]`, `getObject(id)`, `getScene(id)`, `objectsByCategory(c: CategoryId)` trong `src/content/index.ts`; `Review` tại `#/review`.

Mỗi món: 5–9 bước, đi từ nét dựng (`construction: true`) đến nét chính rồi chi tiết; mỗi nét vẽ được trong một lần đưa tay; đường cong dùng ít điểm điều khiển (≤ 5, trừ `ellipse`). Dàn bước:

| id · tên · nhóm | Các bước (bộ phận vi · en) |
|---|---|
| `vase` · lọ hoa · vase · home | hình trứng dựng thân; thân lọ · body; cổ lọ · neck; miệng lọ · rim; cành · stem (2 nét); bông hoa · flower; lá · leaf |
| `person-standing` · người đứng · person · living | trục dọc và vòng đầu dựng; đầu · head; thân · body; tay · arm (2 nét); chân · leg (2 nét); bàn chân · foot |
| `bus` · xe buýt · bus · vehicles | hình chữ nhật dựng; thân xe · body; bánh xe · wheel (2 nét); cửa sổ · window (3 nét); cửa · door; đèn · headlight |
| `bridge` · cây cầu · bridge · buildings | đường mặt cầu dựng; mặt cầu · deck; vòm · arch; trụ cầu · pillar (2 nét); lan can · railing |
| `palm-tree` · cây dừa · palm tree · nature | đường cong dựng thân; thân cây · trunk (2 nét); lá · leaf (5 nét, mỗi nét một tàu lá); quả dừa · coconut |
| `sun` · mặt trời · sun · nature | vòng tròn · (không có part); tia nắng · ray (8 nét ngắn, chia hai bước) |

`aliases` cho mỗi món gồm các cách gọi thường gặp (ví dụ `bus`: "xe bus", "xe buyt", "ô tô buýt"; `person-standing`: "người", "con người", "human"). Mỗi bước có `hint` ngắn bằng tiếng Việt; `why` cho ít nhất các bước nét dựng (ví dụ: "Vẽ nhẹ một hình trứng trước để biết lọ to chừng nào.").

Cảnh `summer-sea` · Mùa hè bên biển · summer by the sea: nền gồm đường chân trời (ngang, y = 0.42), mép bờ (cong nhẹ, quanh y = 0.72), hai nét sóng. Ô, đơn vị sân khấu, không chồng nhau: `sun` {x 0.95, y 0.06, w 0.24, h 0.24}; `bridge` {x 0.08, y 0.30, w 0.55, h 0.22}; `palm-tree` {x 0.05, y 0.56, w 0.28, h 0.40}; `bus` {x 0.55, y 0.70, w 0.55, h 0.26}.

`Review`: liệt kê mọi món; mỗi món một hàng gồm tên hai tiếng và một dãy hình nhỏ, hình thứ n vẽ các bước 1..n (nét dựng mờ), kèm `hint` và `part` của bước n; cuối hàng là hình hoàn chỉnh không nét dựng. Sau đó mỗi cảnh một hình hoàn chỉnh có viền các ô.

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Task này chạy **trước** Task 10; tự thêm đường dẫn `#/review` vào `src/app.tsx`.
- Bảng dàn bước được ưu tiên hơn con số "5–9 bước": `sun` có thể chỉ 3–4 bước. Lá dừa có thể chia hai bước.
- `hint` không dùng chữ "điểm" (một kiểm thử ở Task 10 cấm chữ này để chặn việc hiện điểm số).
- `Review` dùng `objectGuide` / `sceneGuide` rồi `drawThumbnail`.
- Bước 6 (gọi agent soát) do người điều phối làm, không phải agent dựng.

- [ ] **Step 1:** Viết kiểm thử thất bại trong `tests/content/all.test.ts`:

```ts
test.each(allObjects)('$id hợp lệ', o => expect(validateObject(o)).toEqual([]))
test.each(allScenes)('$id hợp lệ', s => expect(validateScene(s, id => !!getObject(id))).toEqual([]))
test('id không trùng nhau', ...)
test('có đủ 6 món và 1 cảnh của mẻ đầu', ...)
test('mỗi món tìm được bằng tên tiếng Việt không dấu và tên tiếng Anh', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Soạn 6 món và cảnh; viết `index.ts` và `Review.tsx`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Mở `#/review` trong trình duyệt, chụp màn hình, tự xem từng món: có ra đúng món không, có nét nào lơ lửng hay lệch không. Sửa cho đến khi mỗi món nhìn là nhận ra.
- [ ] **Step 6:** Gọi agent `sketch-lesson-reviewer` soát 6 món và cảnh. Sửa mọi mục thuộc loại "dạy sai hoặc hình hỏng" và "khó chịu hơn cần thiết"; mục sở thích thì ghi lại để hỏi chủ dự án ở Task 15. Chạy lại `npm test`.
- [ ] **Step 7:** Commit: `feat: first content batch (6 objects, 1 scene) and review page`.

---

### Task 12: Trang đầu, tìm kiếm, duyệt nhóm, chọn cảnh

**Files:**
- Create: `src/screens/Browse.tsx`, `src/screens/SceneSetup.tsx`
- Modify: `src/screens/Home.tsx`, `src/app.tsx`
- Test: `tests/screens/Home.test.tsx`, `tests/screens/SceneSetup.test.tsx`

**Interfaces:**
- Consumes: `search`, `allObjects`, `objectsByCategory`, `allScenes`, `CATEGORY_NAMES`, `db`, `drawThumbnail`, `sceneGuide`, `navigate`.
- Produces: `Home`, `Browse` (`#/browse`), `SceneSetup` (`#/scene/:id`). `SceneSetup` chuyển sang `#/draw/scene/:id` kèm tham số `?o=` và `?l=` như định nghĩa ở Task 10.

Hành vi:
- `Home`: ô tìm kiếm ở trên cùng; gõ là hiện kết quả ngay bên dưới dạng thẻ có hình nhỏ và tên hai tiếng; chạm thẻ là vào `#/draw/object/:id`. Dưới ô tìm kiếm: hai nút lớn **Vẽ một cảnh** và **Vẽ tự do**; một hàng "Xem theo nhóm" dẫn tới `#/browse`; tối đa 4 tranh gần đây dẫn tới `#/gallery`. Ở góc: lối vào cài đặt. Nếu có `InProgress`, hiện một thẻ **Vẽ tiếp** ở trên cùng.
- Tìm không thấy: hiện "Chưa có '<từ đã gõ>' trong thư viện." và nút **Ghi lại để thêm sau** (gọi `db.addWish`), bấm xong đổi thành "Đã ghi lại."; bên dưới gợi ý vài món có sẵn.
- `Browse`: các nhóm theo `CATEGORY_NAMES`, mỗi nhóm một lưới thẻ; nhóm rỗng thì ẩn.
- **Vẽ một cảnh**: có một cảnh thì vào thẳng `SceneSetup`; nhiều hơn thì hiện danh sách cảnh.
- `SceneSetup`: hình xem trước của cảnh với các ô; chạm một ô mở danh sách món để đổi; có nút đưa ô về món mặc định; dòng "Khoảng N bước"; hai nút **Vẽ theo** (mức đang lưu trong cài đặt, tối đa 3) và **Tự vẽ** (mức 4).

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Hình xem trước ở `SceneSetup` có nhãn hai tiếng cho từng ô (ẩn tiếng Anh khi đã tắt).

- [ ] **Step 1:** Viết kiểm thử thất bại:

```tsx
test('gõ "lo hoa" hiện thẻ lọ hoa · vase', ...)
test('gõ thứ không có hiện lời mời ghi lại và bấm thì lưu vào danh sách mong muốn', async () => {
  // gõ "khủng long" → thấy "Chưa có" → bấm "Ghi lại để thêm sau"
  expect(await db.getWishlist()).toEqual(['khủng long'])
})
test('ô tìm kiếm rỗng không hiện kết quả lẫn thông báo chưa có', ...)
test('có buổi vẽ dở thì hiện thẻ Vẽ tiếp', ...)
test('đổi món trong một ô rồi đưa về mặc định', ...)
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết các màn hình.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Kiểm bằng tay: từ trang đầu tìm "xe bus" và vẽ; vào cảnh, đổi xe buýt thành lọ hoa, vẽ theo hết cảnh. Đếm số lần chạm từ lúc mở đến nét đầu tiên cho mỗi lối và ghi vào thông điệp commit.
- [ ] **Step 6:** Commit: `feat: home, search, browse, scene setup`.

---

### Task 13: Vẽ tự do, bộ sưu tập, cài đặt

**Files:**
- Create: `src/screens/Free.tsx`, `src/screens/Gallery.tsx`, `src/screens/Settings.tsx`
- Modify: `src/app.tsx`
- Test: `tests/screens/Gallery.test.tsx`, `tests/screens/Settings.test.tsx`

**Interfaces:**
- Consumes: `createSurface`, `drawUserStroke`, `db`, `Drawing`.
- Produces: `Free` (`#/free`), `Gallery` (`#/gallery`), `Settings` (`#/settings`).

Hành vi:
- `Free`: trang trắng; bút và tẩy; ba cỡ nét; **Hoàn tác**; **Xong** lưu `Drawing` kind `'free'` rồi về bộ sưu tập. Tẩy xóa nguyên nét bị chạm (không tẩy theo điểm ảnh). Rời trang khi đang có nét thì tự lưu, không hỏi, không mất.
- `Gallery`: lưới tranh mới nhất trước, mỗi tranh vẽ lại từ `strokes`; dưới tranh từ bài là tên hai tiếng (ẩn tiếng Anh nếu đã tắt). Chạm tranh để xem lớn, với **Lưu ảnh** (xuất PNG nền trắng qua `canvas.toBlob`, dùng `navigator.share` khi có, không thì tải xuống) và **Xóa** (hỏi lại một lần). Chưa có tranh: "Chưa có bức nào. Vẽ một cái nhé?" kèm nút về trang đầu.
- `Settings`: mức hỗ trợ mặc định (bốn tên như ở Task 10); bật tắt **Hiện tiếng Anh**; bật tắt **So nét của tôi với nét mẫu** (mặc định tắt); danh sách mong muốn, xem và xóa từng mục.

- [ ] **Step 1:** Viết kiểm thử thất bại: bộ sưu tập rỗng hiện lời mời; tranh hiện theo thứ tự mới nhất trước kèm tên hai tiếng; tắt tiếng Anh trong cài đặt thì `db.getSettings()` trả về `english: false` và bộ sưu tập không còn chữ tiếng Anh; xóa một tranh cần xác nhận.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Viết ba màn hình.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Kiểm bằng tay: vẽ tự do, tẩy một nét, hoàn tác, xong; thấy tranh trong bộ sưu tập; lưu ảnh.
- [ ] **Step 6:** Commit: `feat: free drawing, gallery, settings`.

---

### Task 14: Cài lên màn hình chính và chạy khi mất mạng

**Files:**
- Modify: `vite.config.ts`, `index.html`, `src/main.tsx`
- Create: `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` (180×180)

**Interfaces:**
- Consumes: bản dựng của các task trước.
- Produces: `manifest.webmanifest` và service worker trong `dist/`.

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Nếu bản `vite-plugin-pwa` mới nhất chưa hỗ trợ bản Vite đang dùng, hạ Vite xuống bản được hỗ trợ thay vì ép cài.

- [ ] **Step 1:** Cấu hình `vite-plugin-pwa`: `registerType: 'autoUpdate'`; manifest với `name: 'Sketch'`, `lang: 'vi'`, `display: 'standalone'`, `orientation: 'any'`, `background_color` và `theme_color` bằng màu nền giấy, ba biểu tượng; precache mọi tài nguyên của bản dựng. Biểu tượng: một nét bút đơn giản trên nền giấy, tự vẽ.
- [ ] **Step 2:** `npm run build`, rồi `npm run preview`. Mở trong trình duyệt, vào công cụ phát triển.

Kỳ vọng: manifest được nhận, service worker ở trạng thái hoạt động; bật chế độ ngoại tuyến rồi tải lại, ứng dụng vẫn mở, tìm kiếm và vẽ một món vẫn chạy; không có yêu cầu mạng nào thất bại ngoài chính trang.

- [ ] **Step 3:** `npm test` → PASS toàn bộ.
- [ ] **Step 4:** Commit: `feat: installable offline PWA`.

---

### Task 15: Soát trải nghiệm và điểm dừng cho chủ dự án

**Files:**
- Modify: các file giao diện theo kết quả soát.
- Create: `docs/superpowers/plans/2026-12-31-first-playable-checkpoint.md`

**Interfaces:**
- Consumes: ứng dụng chạy được.
- Produces: ghi chú điểm dừng cho chủ dự án và đầu vào cho kế hoạch thứ hai.

**Bổ sung khi thực hiện** (ưu tiên hơn phần còn lại của task nếu khác nhau):

- Bước 1 (gọi agent soát) do người điều phối làm, không phải agent dựng.

- [ ] **Step 1:** Chạy `npm run dev`. Gọi agent `sketch-ux-reviewer` soát toàn bộ luồng: trang đầu → tìm → vẽ một món ở cả bốn mức; cảnh; vẽ tự do; bộ sưu tập; cài đặt. Nêu riêng cho nó câu hỏi: tự sang bước sau 400 ms có gây bất ngờ không.
- [ ] **Step 2:** Sửa mọi mục "chặn hoặc làm hỏng trải nghiệm" và "gây vướng hoặc căng thẳng". Mục trau chuốt thì ghi vào ghi chú điểm dừng. `npm test` → PASS.
- [ ] **Step 3:** Commit: `fix: address UX review`.
- [ ] **Step 4:** Viết ghi chú điểm dừng bằng tiếng Việt, gồm:
  - Cách thử trên iPad mà không cần đưa lên mạng: máy tính chạy `npm run dev -- --host`, iPad cùng Wi-Fi mở địa chỉ mà lệnh in ra. Nói rõ cách này thử được việc vẽ, nhưng chưa thử được cài lên màn hình chính và chạy ngoại tuyến vì hai việc đó cần https.
  - Danh sách việc cần chủ dự án thử trên iPad thật: tì tay khi vẽ bằng Pencil; lực nhấn; độ trễ nét; vẽ bằng tay trái và tay phải; xoay máy giữa chừng; nút có vừa tầm không; nét đứt có dễ tô không; ngưỡng gợi ý lên mức có hợp không (`MATCH_MAX`, `NEAR_MAX`).
  - Câu hỏi chốt phong cách: 6 món này có đúng kiểu hình họ muốn vẽ không; món nào cần sửa.
  - Các mục sở thích còn treo từ hai agent soát.
  - Hai việc cần họ quyết: có đưa bản thử lên Vercel không; và danh sách 29 món, 3 cảnh còn lại ở spec mục 8 có cần đổi không.
- [ ] **Step 5:** Commit: `docs: first playable checkpoint notes`. **Dừng ở đây và báo chủ dự án.** Không đưa lên mạng. Kế hoạch thứ hai (nội dung còn lại, bài đọc, luyện nét, thư viện nguồn, xuất/nhập tiến độ) được viết sau khi có phản hồi của họ.
