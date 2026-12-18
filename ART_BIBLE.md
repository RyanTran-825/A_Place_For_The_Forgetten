# Art Bible — A Place for the Forgotten

Mỗi khung cảnh phải giống một nơi từng tồn tại trong ký ức của ai đó: đẹp, yên tĩnh, hơi buồn.

## Kỹ thuật
- Độ phân giải gốc 480×270, lưới 16×16 px, góc nhìn top-down hơi nghiêng. Nội thất phóng ×2.
- Mọi sprite vẽ bằng code (`src/art/pix.ts`): tự viền tối `#1b1724`, đổ bóng về phía tím `#1c1830`, ánh sáng từ trên-trái.
- Cây và bụi dùng 3 tông (bóng / thân / sáng) cộng một viền tím ở mặt dưới.

## Bảng màu
| Vai trò | Màu |
|---|---|
| Xanh đêm (UI, bóng tối) | `#151a2c` `#1d2440` |
| Xanh xám (cỏ, rừng) | `#5f7d62` `#34504c` |
| Nâu gỗ | `#6b4a35` `#80634d` |
| Vàng đèn (điểm sáng có ý nghĩa) | `#e2c27a` `#ffd98f` |
| Tím nhạt (ký ức, hoa, hoàng hôn) | `#c9b6e8` |
| Giấy cũ | `#efe5cf` |

## Ánh sáng & màu theo thời gian
- Ngày `#fcf8f0`, giờ vàng `#ffd0a8`, hoàng hôn tím `#b896c4`, đêm `#424e8a` (nhân màu).
- Khu vực đổi độ bão hoà theo trạng thái: Forgotten −0.34, Remembered −0.06, Restored +0.08.
- Đèn đường, cửa sổ, nến chỉ sáng khi có lý do (đêm, có người ở, đã khôi phục điện).

## Chuyển động
Cỏ cao lay theo gió, lá rơi (cánh hoa ở khu vườn), khói ống khói, bụi trong vệt nắng, mưa trên kính, đom đóm, bóng mây trôi, hạt film nhẹ. Không có chuyển động gấp.

## Kể chuyện bằng môi trường
- Khói ống khói nhà Elian chỉ có khi ông đã về nhà; nhà xanh có khói sau khi rừng được nhớ lại.
- Bưu điện đầy thư, đồng hồ, ô; ngọn hải đăng ngập những chồng thư không tem.

## Giao diện
- Khung pixel 9-slice sinh trong `src/ui/frames.ts`: night (hội thoại, HUD, ký ức), wood (thẻ tên, chân dung), paper/slip (thư, lựa chọn, sổ tay).
- Chữ: VT323 cho thoại/HUD, Cormorant Garamond cho thư, nhật ký, tiêu đề.
- Nhật ký là sổ tay có gáy khâu và thẻ đánh dấu màu; thư có tem hải đăng, dấu bưu điện, sáp niêm phong.
