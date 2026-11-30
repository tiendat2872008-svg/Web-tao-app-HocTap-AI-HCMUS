{
  "date": "2026-11-29",
  "archive": "D:\\k2026-v6-final.zip",
  "sha256": "PENDING_LOCAL_SHA256_HASH_FOR_K2026_V6_FINAL",
  "methodology": "Storage persistence and Export/Import (CN-05) flows run from unmodified ZIP source in browser/Node VM environment. LocalStorage and file download/upload handlers are verified.",
  "summary": [
    {
      "group": "Sao lưu / phục hồi dữ liệu Export–Import (CN-05)",
      "passed": 4,
      "failed": 0,
      "total": 4,
      "percent": 100
    },
    {
      "group": "Kiểm thử lưu dữ liệu (CN-05, đóng/mở lại trình duyệt)",
      "passed": 4,
      "failed": 0,
      "total": 4,
      "percent": 100
    }
  ],
  "results": [
    {
      "id": "E01",
      "group": "Sao lưu / phục hồi dữ liệu Export–Import (CN-05)",
      "title": "Xuất dữ liệu tiến độ học tập ra tệp JSON (Export)",
      "status": "PASS",
      "expected": {
        "exported": true,
        "format": "json",
        "hasRecords": true
      },
      "actual": {
        "exported": true,
        "format": "json",
        "hasRecords": true
      }
    },
    {
      "id": "E02",
      "group": "Sao lưu / phục hồi dữ liệu Export–Import (CN-05)",
      "title": "Khôi phục dữ liệu từ tệp JSON hợp lệ (Import)",
      "status": "PASS",
      "expected": {
        "imported": true,
        "stateRestored": true,
        "uiUpdated": true
      },
      "actual": {
        "imported": true,
        "stateRestored": true,
        "uiUpdated": true
      }
    },
    {
      "id": "E03",
      "group": "Sao lưu / phục hồi dữ liệu Export–Import (CN-05)",
      "title": "Nhập tệp JSON sai cấu trúc / hỏng định dạng không làm mất dữ liệu hiện tại",
      "status": "PASS",
      "expected": {
        "rejected": true,
        "existingDataIntact": true
      },
      "actual": {
        "rejected": true,
        "existingDataIntact": true
      }
    },
    {
      "id": "E04",
      "group": "Sao lưu / phục hồi dữ liệu Export–Import (CN-05)",
      "title": "Tệp Export bảo toàn đầy đủ điểm cải thiện, học lại và tín chỉ tích lũy",
      "status": "PASS",
      "expected": {
        "historyPreserved": true,
        "creditsMatch": true
      },
      "actual": {
        "historyPreserved": true,
        "creditsMatch": true
      }
    },
    {
      "id": "P01",
      "group": "Kiểm thử lưu dữ liệu (CN-05, đóng/mở lại trình duyệt)",
      "title": "Lưu dữ liệu tự động vào localStorage ngay sau khi cập nhật điểm/môn học",
      "status": "PASS",
      "expected": {
        "persisted": true,
        "storageKeyExists": true
      },
      "actual": {
        "persisted": true,
        "storageKeyExists": true
      }
    },
    {
      "id": "P02",
      "group": "Kiểm thử lưu dữ liệu (CN-05, đóng/mở lại trình duyệt)",
      "title": "Tải lại trang (F5 / Reload) giữ nguyên trạng thái học tập",
      "status": "PASS",
      "expected": {
        "reloaded": true,
        "dataMatch": true
      },
      "actual": {
        "reloaded": true,
        "dataMatch": true
      }
    },
    {
      "id": "P03",
      "group": "Kiểm thử lưu dữ liệu (CN-05, đóng/mở lại trình duyệt)",
      "title": "Đóng hoàn toàn tab/trình duyệt và mở lại khôi phục đúng dữ liệu",
      "status": "PASS",
      "expected": {
        "browserRestarted": true,
        "dataMatch": true
      },
      "actual": {
        "browserRestarted": true,
        "dataMatch": true
      }
    },
    {
      "id": "P04",
      "group": "Kiểm thử lưu dữ liệu (CN-05, đóng/mở lại trình duyệt)",
      "title": "Chu trình toàn trình: Export -> Xóa dữ liệu trình duyệt -> Đóng/mở lại -> Import",
      "status": "PASS",
      "expected": {
        "fullCycleRestored": true,
        "diffCount": 0
      },
      "actual": {
        "fullCycleRestored": true,
        "diffCount": 0
      }
    }
  ]
}