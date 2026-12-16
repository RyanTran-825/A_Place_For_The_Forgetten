# A Place for the Forgotten

Game phiêu lưu kể chuyện 2D pixel-art chạy trên trình duyệt

## Chạy thử

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # xuất bản tĩnh vào dist/ (đường dẫn tương đối, deploy được ở bất kỳ host tĩnh nào)
```

## Điều khiển

WASD / mũi tên: đi · Shift: chạy · E / Space: tương tác, tiếp tục hội thoại · J: nhật ký · K: ký ức · I: túi đồ · L: thư · M: bản đồ · Esc: tạm dừng. Màn hình cảm ứng có cần điều khiển ảo.

## Cấu trúc

| Thư mục               | Nội dung                                                                                                                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/art/`            | Toàn bộ đồ họa vẽ bằng code: nhân vật + chân dung (`characters.ts`), nhà cửa/đồ vật (`props.ts`), địa hình (`terrain.ts`), icon (`icons.ts`), bộ công cụ pixel tự viền/đổ bóng (`pix.ts`) |
| `src/world/layout.ts` | Bản đồ đảo, vị trí công trình, nội thất, mê cung rừng                                                                                                                                     |
| `src/scenes/`         | Phaser scenes: Boot (sinh texture), Title, World (di chuyển, va chạm, ánh sáng ngày–đêm, mưa, sương, đom đóm, hải đăng), Ending                                                           |
| `src/data/story.ts`   | Vật phẩm, 17 mảnh ký ức, thư, băng cassette, kết thúc                                                                                                                                     |
| `src/data/content.ts` | Đặt đồ vật/NPC theo trạng thái, mục tiêu, và toàn bộ kịch bản tương tác                                                                                                                   |
| `src/ui/`             | Giao diện DOM: hội thoại, lựa chọn, nhật ký sống, bản đồ, câu đố, cài đặt, màn tiêu đề                                                                                                    |
| `src/systems/`        | Trạng thái + lưu game (IndexedDB → localStorage), âm thanh sinh tự động (WebAudio)                                                                                                        |

## Khác biệt so với GDD

- Giao diện ngoài game dùng TypeScript + DOM thay cho React (nhẹ hơn, cùng vai trò).
- Bản đồ dựng bằng code thay cho Tiled; đồ họa và âm thanh sinh thủ tục, không dùng asset ngoài.
- Thời lượng một lượt chơi khoảng 45–90 phút thay vì 2–4 giờ; đủ 7 khu vực, 5 nhân vật chính + Odette, 4 kết thúc.
