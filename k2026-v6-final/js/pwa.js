// Service workers require a secure origin: HTTPS in production or localhost for development.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  // Khi bản mới (CACHE_NAME mới) tiếp quản trang đang mở → tải lại một lần để chạy mã mới.
  // Dữ liệu đã lưu ngay sau mỗi thay đổi; ô điểm đang gõ được ghi khi rời trang (beforeunload).
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;   // lần cài đầu tiên: trang đã chạy mã mới, không cần tải lại
    reloaded = true; location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then(reg => reg.update().catch(() => {}))   // kiểm tra sw.js mới mỗi lần mở (mất mạng thì bỏ qua)
      .catch(error => console.warn('Không thể đăng ký service worker:', error));
  });
}
