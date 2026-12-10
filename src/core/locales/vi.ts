/** Tiếng Việt */

import type { Messages } from '../i18n.js';

export const vi: Messages = {
  phaseFocus: 'Tập trung',
  phaseShortBreak: 'Nghỉ ngắn',
  phaseLongBreak: 'Nghỉ dài',
  paused: 'Đang tạm dừng',
  start: 'Bắt đầu',
  pause: 'Tạm dừng',
  resume: 'Tiếp tục',
  resetAction: 'Đặt lại',
  skipAction: 'Bỏ qua giai đoạn',
  settingsHistory: 'Cài đặt và lịch sử',
  tomatoesToday: 'Hôm nay: {n} quả cà chua',
  todayCount: 'Hôm nay: {n}',
  toLongBreak: 'Còn {n} phiên tới nghỉ dài',
  longBreakNow: 'Nghỉ dài',
  cycleProgress: 'Đã xong {done}/{total} phiên tập trung trong chu kỳ này',

  optionsTitle: 'Gazpacho — Cài đặt & Lịch sử',
  brandTagline: 'Một món súp cà chua lạnh. Cũng là cà chua, ăn lạnh.',
  intervals: 'Khoảng thời gian',
  soundAlerts: 'Âm thanh & thông báo',
  history: 'Lịch sử',
  about: 'Giới thiệu',
  language: 'Ngôn ngữ',

  focusLength: 'Thời lượng tập trung',
  shortBreak: 'Nghỉ ngắn',
  longBreak: 'Nghỉ dài',
  longBreakEvery: 'Nghỉ dài sau mỗi',
  minutesUnit: 'phút',
  sessionsUnit: 'phiên',
  intervalsHint:
    'Tập trung, nghỉ ngắn và nghỉ dài đều có thể từ 1 đến 1440 phút. Chu kỳ nghỉ dài: 1–24 phiên.',

  tickSound: 'Tiếng tích tắc khi tập trung',
  tickVolume: 'Âm lượng tiếng tích tắc',
  chime: 'Chuông báo',
  preview: 'Nghe thử',
  chimeOnEnd: 'Rung chuông khi hết giai đoạn',
  notificationOnEnd: 'Thông báo trên màn hình khi hết giai đoạn',
  autoStartNext: 'Tự động bắt đầu giai đoạn tiếp theo',

  statToday: 'hôm nay',
  statWeek: '7 ngày qua',
  statMonth: 'tháng này',
  statFocusMonth: 'tập trung tháng này',
  last14Days: '14 ngày qua',
  sessionsPerDay: 'Số phiên tập trung hoàn thành mỗi ngày',
  exportCsv: 'Xuất CSV',
  exportJson: 'Xuất JSON',
  importBackup: 'Nhập bản sao lưu',
  historyNote:
    'Lịch sử chỉ nằm trên máy này. Hãy xuất bản sao lưu trước khi xoá dữ liệu trang hoặc chuyển sang máy mới. Không có gì được tải lên.',
  dangerZone: 'Vùng nguy hiểm',
  deleteWarning: 'Xoá lịch sử không thể hoàn tác. Hãy xuất bản sao lưu trước.',
  deleteAll: 'Xoá toàn bộ lịch sử',

  saved: 'Đã lưu',
  exportedCsv: 'Đã xuất {n} phiên dạng CSV',
  exportedJson: 'Đã xuất {n} phiên dạng JSON',
  importedNew: 'Đã nhập {n} phiên mới{skipped}.',
  importedNone: '{n} phiên này đã có trong lịch sử. Không có gì để thêm.',
  unreadableFile: 'Tệp không chứa phiên nào đọc được. Không có gì bị thay đổi.',
  tooLargeFile:
    'Tệp có kích thước {mb} MB, quá lớn để là bản sao lưu Gazpacho. Không có gì bị thay đổi.',
  historyDeleted: 'Đã xoá lịch sử.',
  confirmDelete:
    'Xoá toàn bộ lịch sử Gazpacho trên máy này? Không thể hoàn tác. Hãy xuất bản sao lưu trước nếu bạn có thể cần lại.',

  aboutBody:
    'Gazpacho miễn phí và mã nguồn mở (MIT). Không tài khoản, không quảng cáo, không theo dõi, và tính năng lịch sử sẽ không bao giờ bị bán lại cho bạn.',
  aboutPermissions:
    'Quyền: alarms (báo đúng giờ khi Chrome tạm ngưng tiện ích), storage (cài đặt và lịch sử trên máy bạn), notifications (báo khi hết phiên), offscreen (phát âm thanh trên Manifest V3). Không truy cập thẻ hay lịch sử duyệt web.',
  trademark:
    'Pomodoro® là thương hiệu đã đăng ký của Francesco Cirillo. Gazpacho không liên kết, không được chứng thực hay bảo trợ bởi Francesco Cirillo.',
  versionLine: 'Phiên bản {v} · giấy phép MIT · github.com/tan-yang/gazpacho',

  authorZoneTitle: 'Ghi chú, liên kết và một công thức',
  devNoteTitle: 'Đôi lời từ tác giả',
  devNoteIntro:
    'Tôi làm Gazpacho trong thời gian rảnh, nên nó tiến chậm và làm ít việc. Bộ tính năng nhỏ là cố ý.',
  devNotePrivacy:
    'Không tài khoản, không quảng cáo, không theo dõi. Tôi không biết bạn dùng nó bao lâu hay tập trung vào ngày nào. Lịch sử nằm trong trình duyệt của bạn, và bạn có thể xuất ra mang theo.',
  devNoteFeatures:
    'Có những thứ tôi cố ý không làm: chuỗi ngày, huy hiệu, bảng xếp hạng. Chúng khiến người ta nhìn vào con số thay vì hoàn thành công việc.',
  devNotePermissions:
    'Các quyền nó yêu cầu được giải thích ở trên. Nó không đọc thẻ hay lịch sử duyệt web của bạn.',
  devNoteSupport:
    'Nếu nó giúp bạn ít mất tập trung hơn vài lần, bạn có thể mời tôi một ly cà phê',
  recommendTitle: 'Cũng trên kệ của tôi',
  tradingClockDesc: 'Đồng hồ cho thị trường: cho biết mỗi sàn đang mở hay đóng.',
  perritoDesc:
    'Người giữ thời gian màn hình bằng cún con. Một chú chó nhỏ đồng hành khi bạn lướt web và nhẹ nhàng nhắc bạn nghỉ giải lao.',

  recipeTitle: 'Công thức gazpacho',
  recipeIntro:
    'Gazpacho là món súp lạnh từ Andalusia, Tây Ban Nha, ngon nhất vào mùa hè. Cách làm đơn giản. Cà chua chín là thứ duy nhất thực sự quan trọng.',
  recipeIngredients: 'Nguyên liệu',
  recipeServes: '4 người',
  ingredientTomatoes: 'Cà chua chín',
  ingredientCucumber: 'Dưa leo',
  ingredientPepper: 'Ớt chuông đỏ',
  ingredientGarlic: 'Tỏi',
  ingredientBread: 'Bánh mì cũ, bỏ vỏ',
  ingredientOil: 'Dầu ô liu nguyên chất',
  ingredientVinegar: 'Giấm sherry',
  ingredientSalt: 'Muối',
  amountToTaste: 'vừa đủ',
  amountVinegar: '2 thìa canh',
  ingredientWater: 'Nước đá, nếu muốn loãng hơn',
  recipeToppings:
    'Khi dọn, nếu thích: cà chua, dưa leo và ớt chuông thái hạt lựu, bánh mì nướng giòn, trứng luộc băm, một chút dầu ô liu.',
  recipeSteps: 'Cách làm',
  stepTomatoes:
    'Khứa chữ thập trên cà chua, chần nước sôi 30 giây rồi ngâm nước lạnh. Bóc vỏ, bỏ hạt và cắt nhỏ.',
  stepVegetables:
    'Gọt vỏ dưa leo và cắt nhỏ. Bỏ hạt, bỏ cuống ớt chuông rồi cắt nhỏ. Bóc tỏi.',
  stepBread: 'Xé bánh mì thành miếng, ngâm nước cho mềm rồi vắt bớt nước.',
  stepBlend:
    'Cho cà chua, dưa leo, ớt chuông, tỏi và bánh mì vào máy xay cùng muối và giấm. Xay ở tốc độ thấp trước.',
  stepOil: 'Từ từ thêm dầu ô liu và xay tiếp cho đến khi súp mịn và đều màu.',
  stepAdjust: 'Thêm nước đá cho đến khi đạt độ đặc bạn muốn. Muốn mịn hơn thì lọc qua rây.',
  stepSeason: 'Nếm thử và chỉnh muối, giấm.',
  stepChill: 'Để lạnh ít nhất 2 giờ. Khi ăn phải thật lạnh.',
  stepServe: 'Để nguyên liệu ăn kèm trong các bát nhỏ để mọi người tự thêm tại bàn.',

  notifyFocusDone: 'Xong phiên tập trung',
  notifyBreakOver: 'Hết giờ nghỉ',
  notifyBreakNext: 'Đến lúc nghỉ ngắn.',
  notifyBreakLong: 'Đến lúc nghỉ dài.',
  notifyReadyNext: 'Sẵn sàng cho phiên tập trung tiếp theo.',
};
