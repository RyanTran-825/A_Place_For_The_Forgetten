// Narrative data. The island is the space where the Stranger (childhood name: Wren) left everything they tried to forget.
// Elian = the father as the child remembers him, waiting. Mira = the mother. Noah = the child the Stranger once was.
// Rowan = the part that erases. The Keeper = the grandfather who ran the post office and kept every unsent letter.

export interface Item { name: string; desc: string; icon: string }
export const ITEMS: Record<string, Item> = {
  postcard: { name: 'Tấm bưu thiếp', desc: 'Không người gửi. Một dòng chữ: "There is a place where everything you lost still exists." Con tem in hình ngọn hải đăng.', icon: 'postcard' },
  lantern: { name: 'Đèn bão', desc: 'The Keeper đưa cho bạn. Ánh sáng ấm, đủ cho vài bước chân trong đêm.', icon: 'lantern' },
  cafe_letter: { name: 'Thư gửi Quán Lặng', desc: 'Phong bì ố vàng. Ngoài bìa: "Gửi quán Lặng — bàn cạnh cửa sổ". Ký tên: M.', icon: 'letter' },
  tea: { name: 'Tách trà gừng', desc: 'Odette pha. Kỳ lạ là nó không hề nguội. "Cho người lái tàu," cô dặn.', icon: 'tea' },
  watch: { name: 'Đồng hồ bỏ túi', desc: 'Kim dừng ở 6:40. Mặt sau khắc nguệch ngoạc: "Cho bố — để bố không bao giờ trễ chuyến. W."', icon: 'watch' },
  cottage_key: { name: 'Chìa khóa nhà ga', desc: 'Chìa khóa căn nhà nhỏ của Elian, phía nam đường ray.', icon: 'key' },
  ticket1: { name: 'Vé tàu (đường ray)', desc: '"Vé trẻ em · MỘT CHIỀU · Ga Lặng → Đất liền · 14/9". Không ghi giờ.', icon: 'ticket' },
  ticket2: { name: 'Vé tàu (phòng chờ)', desc: '"Vé khứ hồi · Ga Lặng → Đồi Hải Đăng · khởi hành 12:15".', icon: 'ticket' },
  ticket3: { name: 'Vé tàu (ngăn kéo)', desc: '"TÀU THƯ · 05:50 · Ga Lặng → Bến phà · chỉ chở bưu kiện". Mặt sau có chữ: "Tàu ra Đất liền luôn chạy sau tàu thư đúng 50 phút."', icon: 'ticket' },
  fuse: { name: 'Cầu chì cũ', desc: 'Một chiếc cầu chì sứ còn tốt. Elian giữ nó "phòng khi thư viện cần".', icon: 'fuse' },
  crayon_red: { name: 'Bút sáp đỏ', desc: 'Mòn gần hết. Màu đỏ của một chiếc khăn quàng.', icon: 'crayon_red' },
  crayon_yellow: { name: 'Bút sáp vàng', desc: 'Màu của đom đóm, và của loài hoa dại mọc ven rừng.', icon: 'crayon_yellow' },
  crayon_blue: { name: 'Bút sáp xanh', desc: 'Màu xanh bạc, như một bức tường gỗ phơi nắng nhiều năm.', icon: 'crayon_blue' },
  garden_key: { name: 'Chìa khóa khu vườn', desc: 'Elian không nhớ vì sao mình có nó. "Hình như tôi từng tưới cây ở đó."', icon: 'key' },
  can: { name: 'Bình tưới', desc: 'Bình tưới bằng thiếc, quai quấn vải.', icon: 'can' },
  can_full: { name: 'Bình tưới (đầy)', desc: 'Nước giếng mát lạnh.', icon: 'can' },
  diary1: { name: 'Nhật ký của Mira — trang 1', desc: '"Con bảo hoa lưu ly giống màu biển lúc sáng sớm. Từ đó, sáng nào mình cũng cắm một cành."', icon: 'page' },
  diary2: { name: 'Nhật ký của Mira — trang 2', desc: '"Anh ấy lại hái cúc trắng dọc đường ray, giấu sau lưng rồi giả vờ hoa tự mọc trong túi áo. Ba mươi năm vẫn không đổi trò."', icon: 'page' },
  diary3: { name: 'Nhật ký của Mira — trang 3', desc: '"Sinh nhật mình. Con tự chọn bông thứ ba: hoa vàng li ti ven rừng. Con gọi nó là hoa đom đóm. Bó hoa đẹp nhất mình từng nhận."', icon: 'page' },
  photo1: { name: 'Mảnh ảnh (lưu ly)', desc: 'Một góc ảnh: mái nhà màu xanh.', icon: 'photo' },
  photo2: { name: 'Mảnh ảnh (cúc trắng)', desc: 'Một góc ảnh: chiếc mũ lái tàu.', icon: 'photo' },
  photo3: { name: 'Mảnh ảnh (hoa vàng)', desc: 'Một góc ảnh: một chiếc khăn quàng đỏ.', icon: 'photo' },
  cassette1: { name: 'Băng cassette "Ga"', desc: 'Nhãn viết tay: "thử máy — 14/9". Có thể nghe ở radio bưu điện.', icon: 'cassette' },
  cassette2: { name: 'Băng cassette "Vườn"', desc: 'Nhãn: "ru con". Có thể nghe ở radio bưu điện.', icon: 'cassette' },
  cassette3: { name: 'Băng cassette "Hồ sơ"', desc: 'Nhãn đánh máy: "Biên bản 21/8 — lưu trữ". Có thể nghe ở radio bưu điện.', icon: 'cassette' },
  page1: { name: 'Trang sổ đăng bạ (I)', desc: 'Một trang bị xé khỏi Sổ đăng bạ, tập IX.', icon: 'page' },
  page2: { name: 'Trang sổ đăng bạ (II)', desc: 'Một trang bị xé khỏi Sổ đăng bạ, tập IX.', icon: 'page' },
  page3: { name: 'Trang sổ đăng bạ (III)', desc: 'Một trang bị xé khỏi Sổ đăng bạ, tập IX.', icon: 'page' },
  page4: { name: 'Trang sổ đăng bạ (IV)', desc: 'Một trang bị xé khỏi Sổ đăng bạ, tập IX.', icon: 'page' },
  doctor_note: { name: 'Phiếu khám tháng Tư', desc: '"Bệnh nhân: Mira. Chẩn đoán: suy tim tiến triển. Tiên lượng: khoảng sáu tháng. Bệnh nhân yêu cầu không báo cho con."', icon: 'page' },
  iron_key: { name: 'Chìa khóa sắt', desc: 'Noah đưa cho bạn. "Ông bảo đưa cái này khi bạn nhớ ra."', icon: 'key' },
  shell: { name: 'Vỏ sò', desc: 'Vỏ sò nhặt trên bờ cát. Bạn không rõ mình nhặt để làm gì — chỉ là tay tự cúi xuống.', icon: 'shell' },
  bottle: { name: 'Chai thủy tinh', desc: 'Câu được ở cuối bến. Bên trong có một mảnh giấy cuộn tròn.', icon: 'bottle' },
};

export interface Memory { title: string; text: string; who: string }
export const MEMORIES: Record<string, Memory> = {
  c1: { who: 'Café', title: 'Bàn Chủ nhật', text: 'Ba chiếc tách trên một chiếc bàn cạnh cửa sổ. Trà gừng, cà phê sữa, ca cacao có hai viên kẹo dẻo. Có một chiếc ghế ở giữa, thấp hơn hai chiếc còn lại.' },
  e1: { who: 'Elian', title: 'Chiếc đồng hồ dừng', text: 'Một đứa trẻ dành dụm cả mùa hè để mua chiếc đồng hồ cũ ở chợ phiên, rồi tự khắc chữ bằng đinh. Chữ W bị lệch.' },
  e2: { who: 'Elian', title: 'Sân ga, 6 giờ 40', text: 'Bàn tay nhỏ áp lên cửa kính toa tàu. "Con về chuyến sau, bố nhé." Người đàn ông gật đầu, và không rời sân ga cho đến khi tàu khuất.' },
  e3: { who: 'Elian', title: 'Bức ảnh trên bàn', text: 'Một người đàn ông đội mũ lái tàu bế một đứa trẻ quàng khăn đỏ. Khuôn mặt đứa trẻ bị nước làm nhòe, như ai đó đã khóc lên nó.' },
  e4: { who: 'Elian', title: 'Lời hứa', text: 'Con đã hứa sẽ về chuyến sau. Con đã không về. Và ông vẫn mua vé, mỗi ngày, cho cùng một ngày.' },
  m1: { who: 'Mira', title: 'Màu biển lúc sáng sớm', text: '"Mẹ ơi, hoa này màu biển kìa." Từ hôm ấy, trên bàn ăn sáng luôn có một cành lưu ly.' },
  m2: { who: 'Mira', title: 'Cúc trắng dọc đường ray', text: 'Ông giấu hoa sau lưng, nháy mắt với con, rồi giả vờ ngạc nhiên khi hoa "tự mọc" trong túi áo. Mẹ năm nào cũng giả vờ tin.' },
  m3: { who: 'Mira', title: 'Bó hoa sinh nhật', text: 'Lưu ly, cúc trắng, và hoa đom đóm. Mẹ cười đến ho. Con tưởng mẹ ho vì cười.' },
  m4: { who: 'Mira', title: 'Ba người trước ngôi nhà xanh', text: 'Tấm ảnh duy nhất cả ba người cùng nhìn vào ống kính. Đứa trẻ đứng giữa, quàng chiếc khăn đỏ mẹ đan.' },
  n1: { who: 'Noah', title: 'Bức tranh ba người', text: 'Một ngôi nhà, ba người que, và một khoảng trống bên cạnh như thể ai đó đã quên mất mình định vẽ gì.' },
  n2: { who: 'Noah', title: 'Màu xanh của ngôi nhà', text: 'Ngôi nhà ở bìa rừng sơn màu xanh bạc. Bố sơn lại mỗi mùa xuân. Năm cuối cùng, không ai sơn nữa.' },
  r1: { who: 'Rowan', title: 'Sổ đăng bạ, tập IX', text: 'Tháng Tư: chẩn đoán. Tháng Tám: đêm bão. Tháng Chín: một đám tang, rồi một chuyến tàu. Bốn dòng chữ cho một năm trời.' },
  r2: { who: 'Rowan', title: 'Phiếu khám tháng Tư', text: 'Mẹ đã biết từ tháng Tư. Mẹ dặn không ai được nói cho con. Mẹ muốn con có một mùa hè bình thường.' },
  r3: { who: 'Rowan', title: 'Điều đứa trẻ đã tin', text: '"Vì mình chạy vào rừng, mẹ mới ốm." Đứa trẻ đã tin như vậy suốt mười chín năm. Câu đó chưa bao giờ đúng.' },
  w1: { who: 'Rừng', title: 'Đêm đom đóm', text: 'Mẹ bảo mẹ muốn thấy đom đóm một lần nữa. Con chạy vào rừng tìm cho mẹ. Mẹ đi theo, khoác áo len, đứng giữa khoảng trống ngập ánh sáng. "Đêm nay là đêm đẹp nhất," mẹ nói.' },
  w2: { who: 'Rừng', title: 'Chuyến tàu không trở về', text: 'Đứa trẻ lên chuyến 6:40 và tự hứa một điều khác với lời đã nói với bố: nếu mình không về, sẽ không ai phải đau vì mình nữa.' },
  l1: { who: 'Keeper', title: 'Lá thư gửi chính mình', text: 'Viết năm chín tuổi, gửi cho người lớn sau này. Ông đã giữ nó mười chín năm, trong ngăn kéo dưới ngọn đèn.' },
};

export interface Letter { title: string; from: string; body: string[]; date?: string }
export const LETTERS: Record<string, Letter> = {
  postcard: { title: 'Tấm bưu thiếp', from: '(không người gửi)', body: ['There is a place where everything you lost still exists.', '', 'Bạn đã cất nó trong túi áo suốt nhiều tuần. Bạn không nhớ đã nhận nó thế nào — chỉ nhớ rằng mỗi lần đọc, có gì đó trong ngực nhói lên như một chiếc chuông rất xa.'] },
  L1: { title: 'Lá thư đầu tiên', from: 'không ký tên — chỉ có hình một con chim nhỏ', date: 'đóng dấu: mười một năm trước', body: ['Gửi ai đó ở bưu điện,', 'Tôi không biết vì sao tôi viết lá thư này. Tôi chỉ nhớ mùi gỗ cũ, tiếng chuông treo trên cửa, và một người đàn ông râu trắng đóng dấu lên những phong bì.', 'Nếu ông còn ở đó, xin hãy giữ giùm tôi một thứ. Tôi không nhớ đó là thứ gì. Chỉ biết là tôi đã để nó lại.', '— (một con chim nhỏ vẽ bằng bút bi)'] },
  L2: { title: 'Gửi bố', from: 'nét chữ của bạn, khi còn nhỏ hơn', date: 'đóng dấu: mười tám năm trước', body: ['Bố ơi,', 'Hôm nay cô giáo bảo vẽ gia đình. Con vẽ một ngôi nhà, rồi con không biết vẽ ai vào.', 'Con xin lỗi vì chuyến tàu sau. Con đã không lên. Con sợ nếu con về thì mọi thứ sẽ vỡ thêm một lần nữa, và lần này sẽ là lỗi của con thật.', 'Bố đừng chờ con nữa nhé. Nhưng nếu bố vẫn chờ, thì con cũng không giận đâu.'] },
  L3: { title: 'Gửi mẹ', from: 'nét chữ của bạn', date: 'đóng dấu: mười lăm năm trước', body: ['Mẹ,', 'Con vẫn giữ cái lọ thủy tinh. Nó rỗng lâu rồi.', 'Người ta bảo con nên quên đi. Con đã cố. Con quên giọng mẹ trước, rồi đến khuôn mặt. Nhưng mùi hoa ở các cửa hàng thì con không quên được. Mỗi lần đi ngang qua, con lại phải đi đường khác.'] },
  L4: { title: 'Gửi tôi của sau này', from: 'nét chữ của bạn', date: 'đóng dấu: tám năm trước', body: ['Có một câu tôi đã viết rồi xóa đi rất nhiều lần:', '"Lỗi là của mình."', 'Tôi không biết câu đó đúng hay sai. Tôi chỉ biết nó nặng, và tôi đã mang nó đủ lâu để quên mất rằng mình đang mang.'] },
  L5: { title: 'Gửi ông', from: 'nét chữ của bạn — rất gần đây', date: 'đóng dấu: năm nay', body: ['Ông ơi,', 'Cháu không gửi lá thư nào cả. Cháu xin lỗi.', 'Dạo này cháu hay mơ thấy một ngọn đèn quay chậm trên biển. Cháu không biết nó ở đâu. Nhưng cháu nghĩ ông vẫn để đèn sáng.'] },
  bottle: { title: 'Mảnh giấy trong chai', from: 'nét chữ của The Keeper', body: ['Nếu ai đó câu được chai này: đừng sợ. Hòn đảo không giữ ai lại. Nó chỉ giữ những thứ người ta để lại.', 'Và những thứ người ta để lại thì luôn chờ, rất kiên nhẫn, cho đến khi được tìm thấy hoặc được buông ra.'] },
  final: { title: 'Gửi mình khi lớn', from: 'Wren, 9 tuổi', body: [] },
};

export const CASSETTES: Record<string, { title: string; lines: string[] }> = {
  cassette1: { title: 'Băng "Ga" — thử máy, 14/9', lines: ['(tiếng rè rè, tiếng còi tàu xa)', 'Giọng đàn ông: "Một, hai... đèn đỏ là nó đang ghi hả con?"', 'Giọng trẻ con, cười khúc khích: "Bố nói gì đi! Nói như lúc bố đọc thông báo ấy!"', 'Giọng đàn ông, trầm và trang trọng: "Chuyến 6 giờ 40 đi Đất liền sắp khởi hành. Hành khách nhỏ nhất xin giữ chặt vé, và nhớ đường về."', '(tiếng cười, rồi băng hết)'] },
  cassette2: { title: 'Băng "Vườn" — ru con', lines: ['(tiếng mưa rất nhẹ, tiếng gió chuông)', 'Một giọng phụ nữ ngân nga, không lời. Giai điệu lặp lại ba lần, lần nào cũng hơi lệch ở nốt cuối như người hát đang mỉm cười.', 'Giọng ấy thì thầm: "Ngủ đi, chim nhỏ. Mai mẹ dẫn con ra vườn."', '(một tiếng ho, rồi im lặng rất lâu)'] },
  cassette3: { title: 'Băng "Hồ sơ" — biên bản 21/8', lines: ['Giọng đọc khô khốc: "Biên bản lưu trữ, đêm hai mươi mốt tháng Tám."', '"Bão cấp bảy. Một trẻ em mất tích trong rừng phía tây bắc. Người mẹ đi tìm. Cả hai được tìm thấy lúc gần sáng tại khoảng rừng đom đóm, an toàn."', '(dừng lâu)', '"... Không có gì đáng ghi nhận." (tiếng tẩy xóa trên giấy)'] },
};

export const QUIET: string[] = [
  'Sóng đến rồi đi. Bạn đếm được mười bảy con sóng trước khi nhận ra mình đã quên đếm.',
  'Có một con hải âu đứng một chân trên cột bến. Nó nhìn bạn như thể hai người đã quen nhau từ lâu.',
  'Gió mang mùi muối và mùi gỗ ướt. Bạn chợt nghĩ: mùi này mình từng biết.',
  'Bạn ngồi yên. Không có gì phải làm. Lâu lắm rồi bạn mới có cảm giác đó.',
  'Ngoài khơi, sương dựng thành một bức tường mềm. Bên kia bức tường là thế giới bạn vừa rời bỏ.',
  'Bạn nhận ra mình đang ngân nga một giai điệu. Bạn không biết bài đó tên gì.',
];

export const BOOKS: string[][] = [
  ['"Sổ tay người đưa thư", trang 12:', 'Một lá thư không bao giờ thật sự thất lạc. Nó chỉ đang đi đường vòng.'],
  ['"Các loài hoa trên đảo", mục Lưu ly:', 'Tên khác: Forget-me-not, "đừng quên tôi". Hoa nhỏ, xanh như biển lúc sáng sớm. Mọc tốt nơi ẩm, cạnh người hay tưới.'],
  ['"Lịch sử tuyến đường sắt Ga Lặng":', 'Tuyến tàu chưa bao giờ có trên bản đồ chính thức. Hành khách hiếm hoi đều mô tả giống nhau: họ không nhớ mình đã mua vé.'],
  ['"Về đom đóm", sách thiếu nhi:', 'Đom đóm phát sáng để tìm nhau. Nếu con thấy một con đom đóm bay một mình, hãy đứng yên, nó sẽ tìm thấy những bạn khác.'],
];

export const ENDINGS: Record<string, { title: string; sub: string; lines: string[] }> = {
  remember: { title: 'The One Who Remembers', sub: 'Ký ức đau đớn vẫn đáng được giữ.', lines: [
    'Bạn ở lại thêm một mùa.',
    'Bạn học cách pha trà gừng cho đúng vị, học tên từng luống hoa, học giữ một ngọn đèn sáng qua đêm.',
    'Nỗi đau không mất đi. Nhưng giờ nó có hình dạng — một chiếc lọ thủy tinh, một tấm vé, một bức ảnh — và một thứ có hình dạng thì có thể cầm lên, rồi đặt xuống.',
    'Khi bạn rời đảo, bạn mang theo tất cả. Lần đầu tiên sau mười chín năm, hành lý nhẹ hơn.'] },
  letgo: { title: 'The One Who Lets Go', sub: 'Buông bỏ không phủ nhận điều từng tồn tại.', lines: [
    'Chuyến phà sáng đến đúng giờ.',
    'Bạn đứng ở đuôi phà nhìn hòn đảo lùi dần vào sương. Ngọn hải đăng chớp một lần, rồi một lần nữa, rồi chỉ còn màu xám của biển.',
    'Bạn không cố nhớ hết. Bạn chỉ giữ một điều: tất cả đã từng có thật. Những người ấy đã từng yêu bạn, và bạn đã từng yêu họ.',
    'Một thứ đã tồn tại thì không cần ai giữ, nó vẫn sẽ là đã tồn tại.'] },
  keeper: { title: 'The Keeper of Memories', sub: 'Có người không thể cứu ta, nhưng có thể giúp ta tìm đường về.', lines: [
    'Bạn nhận chiếc chìa khóa bưu điện.',
    'Mỗi đêm, hòm thư lại có thư — không còn là thư của bạn nữa, mà của những người lạ đang cố quên một điều gì đó, ở đâu đó ngoài kia.',
    'Bạn đọc chúng, phân loại chúng, và giữ chúng thật cẩn thận. Bạn biết rồi họ sẽ đến.',
    'Một buổi tối mưa, có tiếng mái chèo ở bến cũ. Bạn cầm đèn bão đi xuống. "Cháu đến rồi," bạn nói, và hiểu ra ông đã cảm thấy thế nào.'] },
  forgotten: { title: 'The Forgotten One', sub: 'Bưu điện vẫn sáng đèn.', lines: [
    'Bạn chọn không nhớ.',
    'Sáng hôm sau, Odette pha cà phê và hỏi tên bạn như hỏi một vị khách mới. Elian vẫn ngồi ở sân ga. Mira cắm một bó hoa mà cô không biết vì sao.',
    'Không ai trách bạn. Hòn đảo chưa bao giờ trách ai.',
    'Đêm đó, đèn bưu điện vẫn sáng. Trong hòm thư có một lá thư mới, nét chữ của chính bạn, gửi cho chính bạn — để một ngày nào đó, nếu bạn muốn, bạn có thể quay lại.'] },
};
