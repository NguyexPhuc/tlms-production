# Báo cáo UI/UX

## Candidate Questions

- Chuyển từ danh sách dữ liệu sang trung tâm đánh giá năng lực.
- Header thể hiện loại phiên, trạng thái và điều hướng cha rõ ràng.
- Overview có tổng câu, đã trả lời, còn lại, progress bar và nhóm kỹ năng.
- Nhãn enum được dịch ở tầng hiển thị; giá trị database không đổi.
- Focus mode chỉ hiển thị một câu, đáp án A-D dạng lựa chọn lớn, xác nhận trước khi nộp và khóa double submit.
- Hỗ trợ phím A-D khi focus mode đang mở.
- Result view ưu tiên phản hồi học tập, có các hành động tiếp theo và không hiển thị enum kỹ thuật thô.

## Member Development

- Hero gọn hơn với cấp thành viên, level, XP, tuần hiện tại và mục tiêu.
- Daily Goal dùng dữ liệu backend thống nhất, có tiến độ và trạng thái hoàn thành/empty state.
- Tiến độ thời gian trong roadmap được ghi rõ là tiến độ thời gian, không diễn giải thành mastery.
- Next Actions tách Daily Quest và task được giao.

## Schedule

- Trạng thái nguồn dữ liệu và thời gian cập nhật được đặt gần lịch.
- Ngày hiện tại nổi bật; lịch học, lịch làm và ngày nghỉ có chú giải riêng.
- Tên dài có title/tooltip; bảng cuộn có kiểm soát trên màn hình nhỏ.
- Nút icon dùng Lucide và có vùng bấm phù hợp mobile.

## Responsive và accessibility

- Đã kiểm tra ở 1920, 1440, 768, 390 và 360 px.
- Không phát hiện tràn ngang trong các kịch bản Playwright.
- Focus state, nhãn nút và trạng thái loading được giữ rõ.
- Không thêm UI framework mới; tái sử dụng Tailwind và Lucide hiện có.

