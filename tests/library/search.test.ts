import type { ObjectDef } from '../../src/content/types'
import { normalize, search } from '../../src/library/search'

const obj = (id: string, vi: string, en: string, aliases: string[] = []): ObjectDef => ({
  id,
  name: { vi, en },
  aliases,
  category: 'home',
  aspect: 1,
  steps: [],
})

// Deliberately out of order, so the results show the ranking and not the input order.
const objs = [
  obj('coconut', 'cây dừa', 'coconut tree'),
  obj('bus', 'xe buýt', 'bus', ['xe bus']),
  obj('lamp', 'đèn bàn', 'lamp'),
  obj('bridge', 'cây cầu', 'bridge'),
  obj('vase', 'lọ hoa', 'vase', ['bình hoa']),
  obj('tree', 'cây', 'tree'),
]

const ids = (q: string, list: ObjectDef[] = objs) => search(q, list).map(o => o.id)

test('normalize', () => {
  expect(normalize('  Lọ   HOA ')).toBe('lo hoa')
  expect(normalize('Đèn bàn')).toBe('den ban')
})

test('normalize cho cùng kết quả với chữ dựng sẵn và chữ tổ hợp', () => {
  const text = 'Đường phố, lọ hoa, cái quạt, xe buýt, cửa sổ, ghế gỗ'
  expect(normalize(text.normalize('NFD'))).toBe(normalize(text.normalize('NFC')))
  expect(normalize(text.normalize('NFD'))).toBe('duong pho, lo hoa, cai quat, xe buyt, cua so, ghe go')
})

test.each(['lọ hoa', 'lo hoa', 'LO HOA', 'vase', 'Vas'])('tìm "%s" ra lọ hoa', q => expect(search(q, objs)[0].id).toBe('vase'))

test.each(['NFC', 'NFD'] as const)('gõ dạng %s vẫn tìm ra, dù tên lưu ở dạng nào', form => {
  for (const stored of ['NFC', 'NFD'] as const) {
    const list = [obj('lamp', 'đèn bàn'.normalize(stored), 'lamp')]
    expect(ids('Đèn Bàn'.normalize(form), list)).toEqual(['lamp'])
  }
})

test('tìm theo tên gọi khác', () => expect(search('xe bus', objs)[0].id).toBe('bus'))

test('trùng hoàn toàn đứng trước chứa', () => {
  expect(ids('cây')).toEqual(['tree', 'bridge', 'coconut'])
})

test('thứ hạng: trùng hoàn toàn, bắt đầu bằng, một từ bắt đầu bằng, chứa', () => {
  const list = [
    obj('contains', 'alpha', 'xcat'),
    obj('word', 'beta', 'big cat'),
    obj('prefix', 'gamma', 'catfish'),
    obj('exact', 'zeta', 'cat'),
  ]
  expect(ids('cat', list)).toEqual(['exact', 'prefix', 'word', 'contains'])
})

test('mỗi đồ vật lấy hạng tốt nhất trong các tên và chỉ xuất hiện một lần', () => {
  const list = [
    obj('a', 'a', 'hotcat'),
    obj('b', 'b', 'xcat', ['cat']),
  ]
  expect(ids('cat', list)).toEqual(['b', 'a'])
})

test('cùng hạng thì theo name.vi, theo thứ tự tiếng Việt', () => {
  const list = [obj('e', 'em', 'x cat'), obj('dd', 'đa', 'y cat'), obj('d', 'dù', 'z cat')]
  expect(ids('cat', list)).toEqual(['d', 'dd', 'e'])
})

test('truy vấn nhiều từ khớp từ đầu một từ ở giữa tên', () => {
  const list = [obj('inside', 'a', 'redfire truck'), obj('word', 'b', 'red fire truck')]
  expect(ids('fire tr', list)).toEqual(['word', 'inside'])
})

test('truy vấn rỗng hoặc toàn khoảng trắng trả về mảng rỗng', () => {
  expect(search('', objs)).toEqual([])
  expect(search('   \t ', objs)).toEqual([])
  // A lone tone mark normalizes to nothing.
  expect(search('\u0301', objs)).toEqual([])
})

test('không có kết quả trả về mảng rỗng, không ném lỗi', () => expect(search('khủng long', objs)).toEqual([]))

test('không đổi thứ tự mảng đầu vào', () => {
  const before = objs.map(o => o.id)
  search('cây', objs)
  expect(objs.map(o => o.id)).toEqual(before)
})
