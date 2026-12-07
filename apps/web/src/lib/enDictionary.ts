/**
 * Comprehensive Vietnamese -> English translation dictionary & pattern matcher
 * for seamless 100% VI / EN bilingual switching across static UI, split JSX text nodes,
 * dynamic attributes, and live backend database content.
 */

const EXACT_MAP: Record<string, string> = {
  // =========================================================================
  // 1. Navigation, Brand, Chrome, Cart Drawer, Breadcrumbs & Global UI
  // =========================================================================
  "Đồ cũ kiểm định & đấu giá": "Verified Thrift & Auctions",
  "Trang chủ": "Home",
  "Blindbox": "Blindbox",
  "Blindbox 2Hand": "2Hand Blindbox",
  "Đấu giá": "Auctions",
  "Sàn đồ cũ": "Marketplace",
  "Đồ cũ": "Thrift",
  "Tạp chí": "Journal",
  "An toàn & Chính sách": "Trust & Safety",
  "Đăng nhập": "Sign In",
  "Đăng xuất": "Sign Out",
  "Tìm kiếm": "Search",
  "Tài khoản H²H": "H²H Account",
  "Tài khoản & Ví H²H": "Account & H²H Wallet",
  "Ví & Đơn hàng": "Wallet & Orders",
  "Bảng quản trị": "Admin Console",
  "Đăng nhập tài khoản": "Sign in to account",
  "Chuyển đến nội dung chính": "Skip to main content",
  "Đường dẫn trang": "Breadcrumb navigation",
  "Menu tài khoản": "Account menu",
  "Đóng menu": "Close menu",
  "Mở menu điều hướng": "Open navigation menu",
  "Điều hướng nhanh di động": "Mobile navigation",
  "Tìm sản phẩm đồ cũ hoặc chủ đề": "Search secondhand items or themes",
  "Tìm áo khoác vintage, máy ảnh film, đồ sưu tầm…":
    "Search vintage jackets, film cameras, collectibles…",
  "Giỏ hàng của bạn": "Your Cart",
  "Đóng giỏ hàng": "Close cart",
  "Giỏ hàng đang trống": "Your cart is empty",
  "Chọn hộp Blindbox kiểm định hoặc một món đồ cũ độc bản để bắt đầu.":
    "Pick a verified Blindbox or a one-of-a-kind secondhand find to begin.",
  "Khám phá Blindbox": "Explore Blindbox",
  "Xem sàn đồ cũ": "Browse Marketplace",
  "Đơn hàng đã đủ điều kiện miễn phí vận chuyển (trên 500.000₫).":
    "Your order qualifies for free shipping (over 500,000₫).",
  "Mua thêm": "Add",
  "để được miễn phí vận chuyển (phí chuẩn 30.000₫).":
    "more for free shipping (standard fee 30,000₫).",
  "Tạm tính": "Subtotal",
  "Vận chuyển": "Shipping",
  "Phí vận chuyển": "Shipping Fee",
  "Miễn phí": "Free",
  "Tổng thanh toán": "Total",
  "Tiến hành thanh toán": "Proceed to Checkout",
  "Khám phá": "Explore",
  "Blindbox đồ cũ tuyển chọn": "Curated Secondhand Blindbox",
  "Phòng đấu giá C2C": "C2C Auction Rooms",
  "Sàn đồ cũ trực tiếp": "Direct Secondhand Marketplace",
  "Tạp chí H²H": "H²H Journal",
  "Hỗ trợ & Chính sách": "Support & Policies",
  "Thanh toán, Bảo mật & Escrow 48h": "Payments, Security & 48h Escrow",
  "Ví H²H & Đăng bán lại C2C": "H²H Wallet & C2C Resell",
  "Cổng quản trị vận hành": "Operations Admin Portal",
  "Nền tảng đồ cũ kiểm định kết hợp Blindbox B2C tuyển chọn và sàn đấu giá C2C minh bạch với bảo vệ thanh toán Escrow 48 giờ.":
    "A verified secondhand platform combining curated B2C Blindboxes and transparent C2C auctions protected by 48-hour Escrow.",
  "Đống Đa, Hà Nội": "Dong Da, Hanoi",
  "Liên hệ hỗ trợ:": "Support contact:",
  "© 2026 Hype2Hand · Đống Đa, Hà Nội · Liên hệ hỗ trợ:":
    "© 2026 Hype2Hand · Dong Da, Hanoi · Support contact:",
  "© 2026 Hype2Hand · Đống Đa, Hà Nội · Liên hệ hỗ trợ: support@hype2hand.example":
    "© 2026 Hype2Hand · Dong Da, Hanoi · Support contact: support@hype2hand.example",
  "Tuân thủ Nghị định 117/2025/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15.":
    "Compliant with Decree 117/2025/ND-CP and Personal Data Protection Law 91/2025/QH15.",
  "Không tìm thấy trang bạn yêu cầu": "Page Not Found",
  "Đường dẫn có thể đã thay đổi hoặc sản phẩm đã kết thúc giao dịch.":
    "The link may have changed or this item has already sold.",
  "Quay về trang chủ": "Back to Home",
  "Đang khởi tạo mô hình hộp Blindbox 3D": "Initializing 3D Blindbox studio model",
  "Đang tải 3D Studio…": "Loading 3D Studio…",
  "Đang khởi tạo mô hình Khiên Escrow 3D…": "Initializing 3D Escrow Shield model…",
  "Hộp Blindbox carton niêm phong kèm áo khoác denim vintage đã kiểm định":
    "Sealed kraft Blindbox paired with a verified vintage denim jacket",

  // =========================================================================
  // 2. HomeView Hero & Sections
  // =========================================================================
  "Sàn đồ cũ kiểm định cho người trẻ tại Việt Nam":
    "Verified thrift marketplace in Vietnam",
  "Đồ cũ tuyển chọn, mở hộp và đấu giá minh bạch.":
    "Curated thrift, tactile blindboxes & transparent auctions.",
  "Mỗi sản phẩm đi qua 12 bước kiểm định và vệ sinh trước khi niêm phong QR. Mua Blindbox từ 299.000₫ để nhận vé vào phòng đấu giá C2C hoặc chọn trực tiếp món độc bản với bảo vệ Escrow 48 giờ.":
    "Every item passes 12-step verification and UV sanitization before QR sealing. Grab a Blindbox from 299,000₫ for a free C2C auction pass, or buy one-of-a-kind finds protected by 48h Escrow.",
  "Vào phòng đấu giá": "Enter Auction Rooms",
  "Kiểm định": "Verification",
  "12 bước": "12 steps",
  "Bảo vệ tiền": "Payment Shield",
  "Hoàn tiền lỗi ẩn": "Hidden-Flaw Refund",
  "7 ngày": "7 days",
  "Thẻ HypeFox · Secret 3.2%": "HypeFox Card · Secret 3.2%",
  "Cửa hàng B2C": "B2C Storefront",
  "Cửa hàng B2C tuyển chọn": "Curated B2C Storefront",
  "Công khai tỷ lệ vật phẩm 100%, lọc đúng cỡ áo và tặng kèm 01 Free Session Pass vào phòng đấu giá.":
    "100% disclosed drop odds, true-size filtering, and 01 complimentary Free Session Pass per box.",
  "Xem tất cả Blindbox": "View all Blindboxes",
  "Sàn đấu giá C2C": "C2C Auction House",
  "Phòng đấu giá theo lô tuần tự": "Sequential-Lot Auction Rooms",
  "Định giá minh bạch cho món sưu tầm hiếm với cọc hoàn 100% khi không thắng và bảo vệ Escrow 48 giờ.":
    "Transparent price discovery for rare collectibles with 100% refundable deposit and 48h Escrow protection.",
  "Đang diễn ra": "Live Now",
  "Sắp mở": "Opening Soon",
  "Mở toàn bộ sàn đấu giá": "Explore All Auction Rooms",
  "Mua trực tiếp": "Direct Buy",
  "Sàn đồ cũ theo danh mục": "Secondhand by Category",
  "Hơn 200 sản phẩm chọn lọc, công khai ảnh lỗi thực tế và đánh giá từ người mua đã xác thực.":
    "200+ curated items with disclosed real-flaw photos and verified buyer reviews.",
  "Khám phá toàn bộ sàn đồ cũ": "Browse Full Marketplace",
  "Vòng đời tuần hoàn & Thẻ sưu tầm xác thực":
    "Circular Re-commerce & Verified Collector Cards",
  "Mở hộp chưa hợp gu? Đăng bán lại ngay trong một chạm.":
    "Not your style? Re-list on C2C in one tap.",
  "Mỗi hộp Blindbox đi kèm 01 thẻ Lucky 64 phát hành xác định theo mã đơn hàng và 01 vé vào phòng đấu giá miễn phí. Bạn cũng có thể chuyển thẳng món đồ sang sàn C2C với nhãn kiểm định Hype2Hand Curated và hỗ trợ khấu trừ thuế tự động theo Nghị định 117/2025/NĐ-CP.":
    "Every Blindbox includes 01 deterministic Lucky 64 collector card and 01 free auction pass. You can seamlessly relist directly on C2C with the Hype2Hand Curated badge and automated Decree 117/2025 tax withholding.",
  "Mở ví & Đăng bán C2C": "Open Wallet & Sell C2C",
  "Xem chính sách Escrow": "View Escrow Policy",
  "Các phiên đấu giá tiếp theo đang được chuẩn bị.":
    "Upcoming auction sessions are being prepared.",
  "Phiên đấu giá đồ sưu tầm": "Collectibles Auction Session",

  // =========================================================================
  // 3. Blindbox Storefront, 3D Stage, Spotlight Carousel & CollectorCard3D
  // =========================================================================
  "Blindbox đồ cũ công khai tỷ lệ": "Verified Blindboxes with Disclosed Odds",
  "Mỗi hộp chứa sản phẩm đã vệ sinh, chấm điểm Cond và cam kết giá trị tham khảo tối thiểu 110% giá bán kèm 01 vé vào phòng đấu giá miễn phí.":
    "Each box holds a sanitized, Cond-graded item guaranteed at 110%+ reference value plus 01 free auction room pass.",
  "Đang tải danh mục Blindbox…": "Loading Blindbox catalog…",
  "Chế độ xem hộp Blindbox": "Blindbox view mode",
  "Hộp 3D tương tác": "Interactive 3D Box",
  "Ảnh chụp thực tế": "Real Studio Photos",
  "Xoay 360° · Mở nắp xem thẻ": "Drag 360° · Unbox & Reveal Card",
  "Hộp niêm phong": "Sealed Box",
  "Chứng nhận HypeVerified & vệ sinh": "HypeVerified & Sanitized Certification",
  "Sản phẩm bên trong là đồ 2hand đã qua sử dụng, được kiểm tra bề mặt, đo số đo thực tế, vệ sinh và dán mã QR kiểm định trước khi đóng hộp.":
    "Each box contains a pre-loved item inspected for wear, accurately measured, UV-sanitized, and sealed with a QR inspection passport.",
  "Giá trị tham khảo": "Est. retail value",
  "Chọn phân loại / cỡ:": "Select variant / size:",
  "Tiêu chuẩn": "Standard",
  "Bảng tỷ lệ nhóm vật phẩm (Tổng 100%)": "Disclosed Drop Odds Table (Total 100%)",
  "Tạm hết hàng": "Out of Stock",
  "Thêm vào giỏ": "Add to Cart",
  "Thêm vào giỏ hàng": "Add to Cart",
  "Chọn kích cỡ": "Select Size",
  "Tỷ lệ công khai": "Disclosed Odds",
  "Hoàn tiền 100% trong 7 ngày nếu phát hiện lỗi rách hoặc ố không đúng mô tả.":
    "100% refund within 7 days if undisclosed tears, stains, or defects are found.",
  "Tặng kèm trong mỗi đơn Blindbox đã thanh toán":
    "Included with every paid Blindbox order",
  "Thẻ sưu tầm Lucky 64 Foil · Tỷ lệ xác định SHA-256":
    "Lucky 64 Foil Collector Card · Deterministic SHA-256 Odds",
  "Di chuột để quan sát ánh kim loại trên bề mặt thẻ hoặc chạm để lật xem mặt sau hồ sơ kiểm định 12 bước. Hệ thống phân bổ ngẫu nhiên minh bạch theo trọng số: 50% Normal, 25% Rare, 12.5% Legendary, 9.3% Ultra Legendary và 3.2% Secret.":
    "Hover to inspect the prismatic foil sheen or tap to flip and view the 12-step verification certificate on the back. Transparent weighted allocation: 50% Normal, 25% Rare, 12.5% Legendary, 9.3% Ultra Legendary, and 3.2% Secret.",
  "Tổng bộ thẻ": "Card Set Size",
  "64 thiết kế": "64 designs",
  "Vé đấu giá": "Auction Pass",
  "Phân bổ thẻ": "Card Allocation",
  "Khám phá hộp 3D": "Explore 3D Box",
  "Mở hộp 3D này": "Open 3D Box",
  "Xem hộp 3D": "View 3D Box",
  "Xem chi tiết": "View Details",
  "Mở hộp xem thẻ": "Unbox & Reveal Card",
  "Đóng niêm phong": "Reseal Box",
  "Đóng": "Close",
  "Đóng chú thích": "Close callout",
  "Ảnh tĩnh": "Static Photo",
  "Chuyển sang ảnh chụp tĩnh": "Switch to static photo",
  "Đặt lại góc nhìn 3D": "Reset 3D camera view",
  "Mô hình 3D": "3D Model",
  "Hộp Blindbox Hype2Hand niêm phong": "Sealed Hype2Hand Blindbox",
  "Dấu niêm phong H²H": "H²H Tamper Seal",
  "Huy hiệu niêm phong kim loại chống mở 1 lần, gắn liền hồ sơ kiểm định 12 bước.":
    "Single-use metallic tamper seal linked directly to the 12-step inspection passport.",
  "Hộp Kraft tái chế": "Recycled Kraft Box",
  "Bìa kraft dệt mịn tái chế 100%, không màng co nhựa, bảo vệ chống sốc khi vận chuyển.":
    "100% recycled woven kraft carton, zero plastic shrink-wrap, shock-safe shipping.",
  "Thẻ HypeFox + Free Pass": "HypeFox Card + Free Pass",
  "Mở hộp nhận ngẫu nhiên 1/64 thẻ linh vật HypeFox Foil cùng 01 vé vào phòng đấu giá.":
    "Reveal 1 of 64 foil HypeFox mascot collector cards plus 01 free auction pass.",
  "Điểm kiểm định": "Inspect Points",
  "Bộ sưu tập Blindbox tự dịch chuyển — kéo ngang, bấm ảnh hoặc chọn chấm để xem hộp":
    "Auto-shifting Blindbox spotlight — drag, click a card, or use dots to browse boxes",
  "Xem hộp Blindbox trước": "Previous Blindbox",
  "Xem hộp Blindbox tiếp theo": "Next Blindbox",
  "Chọn nhanh hộp Blindbox": "Select Blindbox",
  "Tuyển chọn kiểm định 12 bước · kèm 01 vé đấu giá":
    "12-step verified curation · includes 01 free auction pass",

  // Blindbox Titles, Taglines, Series, Odds Labels & Full DB Descriptions
  "Áo khoác gió, bomber vintage & hoodie tuyển chọn":
    "Curated windbreakers, vintage bombers & hoodies",
  "Công nghệ Retro": "Retro Tech",
  "Máy ảnh film, máy nghe nhạc & đồ tech hoài cổ":
    "Film cameras, cassette players & nostalgic gear",
  "Sưu tầm Độc bản": "One-of-a-Kind Collectibles",
  "Đồng hồ cổ, kỷ vật độc nhất & phụ kiện hiếm":
    "Vintage timepieces, unique heirlooms & rare finds",
  "Sneaker Cổ Điển": "Classic Sneakers",
  "Giày sneaker cổ điển đã vệ sinh khử khuẩn UV":
    "Classic sneakers UV-sanitized & Cond-graded",
  "Công nghệ Hiện đại": "Modern Tech",
  "Chuột công thái học, bàn phím cơ & phụ kiện số":
    "Ergonomic mice, mechanical keyboards & digital gear",
  "Thiết bị làm việc & phụ kiện công nghệ tuyển chọn":
    "Curated workspace gear & verified tech accessories",
  "Tủ Đồ 2Hand Tuyển Chọn": "Curated 2Hand Wardrobe",
  "Mạch Điện Thập Niên 90": "90s Retro Circuits",
  "Kỷ Vật & Năng Lượng Tái Sinh": "Reborn Keepsakes & Artifacts",
  "Kim Loại Tái Sinh": "Reborn Metals",
  "Ký Ức Tuổi Thơ 90s": "90s Childhood Nostalgia",
  "Denim & Da Tái Sinh": "Reborn Denim & Leather",
  "Thời Gian Cổ Điển": "Classic Timepieces",
  "Gốm Cũ & Không Gian Xanh": "Heritage Ceramics & Green Living",
  "Lưu Trữ Thanh Âm & Chữ Nghĩa": "Archive of Sound & Print",
  "Boss Xanh Bền Vững": "Eco-Friendly Pet Goods",

  // All 20 Blindbox Odds Labels
  "Áo khoác gió / Bomber Vintage · Cond ≥ 8.5": "Windbreaker / Vintage Bomber · Cond ≥ 8.5",
  "Hoodie / Sweatshirt thương hiệu": "Branded Hoodie / Sweatshirt",
  "Sơ mi Flannel / Denim dày": "Heavy Flannel / Denim Shirt",
  "Jacket Limited · Cond 9.5": "Limited Jacket · Cond 9.5",
  "Máy ảnh film 35mm": "35mm Film Camera",
  "Máy nghe nhạc MP3 bỏ túi": "Pocket MP3 Music Player",
  "Radio FM mini": "Mini FM Radio",
  "Máy cassette cầm tay": "Portable Cassette Player",
  "Đồng hồ đeo tay vintage": "Vintage Wristwatch",
  "Mô hình xe kim loại": "Die-Cast Metal Car Model",
  "Bộ huy hiệu tráng men": "Enamel Pin Set",
  "Tượng mini phiên bản giới hạn": "Limited-Edition Mini Figurine",
  "Sneaker canvas cổ thấp": "Low-Top Canvas Sneakers",
  "Sneaker da phối màu": "Colorblock Leather Sneakers",
  "Sneaker runner retro": "Retro Runner Sneakers",
  "Sneaker cổ cao phối màu hiếm": "Rare Colorway High-Top Sneakers",
  "Chuột không dây": "Wireless Mouse",
  "Hub USB‑C đa cổng": "Multi-Port USB-C Hub",
  "Hub USB-C đa cổng": "Multi-Port USB-C Hub",
  "Tai nghe Bluetooth": "Bluetooth Headphones",
  "Bàn phím cơ mini": "Compact Mechanical Keyboard",

  // All 5 Full Blindbox Descriptions (exact DB strings)
  "Hộp bí ẩn Streetwear & Vintage gồm một món đồ 2hand đã kiểm định trong nhóm Tủ Đồ 2Hand Tuyển Chọn. Đây không phải hàng nguyên seal: mỗi hộp là một món đã qua sử dụng, được vệ sinh, ghi nhận khuyết điểm và phân hạng tình trạng trước khi niêm phong hộp giấy tái chế. Tỷ lệ nhận từng nhóm vật phẩm: Áo khoác gió / Bomber Vintage · Cond ≥ 8.5 40% · Hoodie / Sweatshirt thương hiệu 30% · Sơ mi Flannel / Denim dày 20% · Jacket Limited · Cond 9.5 10%. Kèm 01 Free Session Pass và 01 thẻ sưu tầm ngẫu nhiên.":
    "The Streetwear & Vintage Blindbox contains one verified pre-loved piece from our Curated 2Hand Wardrobe. Not factory-new: every item is cleaned, flaw-logged, and Cond-graded before sealing in recycled kraft. Drop odds: Windbreaker / Vintage Bomber (Cond ≥ 8.5) 40% · Branded Hoodie / Sweatshirt 30% · Heavy Flannel / Denim Shirt 20% · Limited Jacket (Cond 9.5) 10%. Includes 01 Free Session Pass and 01 random collector card.",
  "Hộp bí ẩn Công nghệ Retro gồm một món đồ 2hand đã kiểm định trong nhóm Mạch Điện Thập Niên 90. Đây không phải hàng nguyên seal: mỗi hộp là một món đã qua sử dụng, được vệ sinh, ghi nhận khuyết điểm và phân hạng tình trạng trước khi niêm phong hộp giấy tái chế. Tỷ lệ nhận từng nhóm vật phẩm: Máy ảnh film 35mm 45% · Máy nghe nhạc MP3 bỏ túi 30% · Radio FM mini 15% · Máy cassette cầm tay 10%. Kèm 01 Free Session Pass và 01 thẻ sưu tầm ngẫu nhiên.":
    "The Retro Tech Blindbox contains one verified pre-loved device from our 90s Retro Circuits collection. Not factory-new: every piece is circuit-tested, cleaned, flaw-logged, and Cond-graded before sealing in recycled kraft. Drop odds: 35mm Film Camera 45% · Pocket MP3 Player 30% · Mini FM Radio 15% · Portable Cassette Player 10%. Includes 01 Free Session Pass and 01 random collector card.",
  "Hộp bí ẩn Sưu tầm Độc bản gồm một món đồ 2hand đã kiểm định trong nhóm Kỷ Vật & Năng Lượng Tái Sinh. Đây không phải hàng nguyên seal: mỗi hộp là một món đã qua sử dụng, được vệ sinh, ghi nhận khuyết điểm và phân hạng tình trạng trước khi niêm phong hộp giấy tái chế. Tỷ lệ nhận từng nhóm vật phẩm: Đồng hồ đeo tay vintage 35% · Mô hình xe kim loại 30% · Bộ huy hiệu tráng men 25% · Tượng mini phiên bản giới hạn 10%. Kèm 01 Free Session Pass và 01 thẻ sưu tầm ngẫu nhiên.":
    "The One-of-a-Kind Collectibles Blindbox contains one verified pre-loved find from Reborn Keepsakes & Artifacts. Not factory-new: every piece is cleaned, flaw-logged, and Cond-graded before sealing in recycled kraft. Drop odds: Vintage Wristwatch 35% · Die-Cast Metal Car 30% · Enamel Pin Set 25% · Limited Mini Figurine 10%. Includes 01 Free Session Pass and 01 random collector card.",
  "Hộp bí ẩn Sneaker Cổ Điển gồm một món đồ 2hand đã kiểm định trong nhóm Tủ Đồ 2Hand Tuyển Chọn. Đây không phải hàng nguyên seal: mỗi hộp là một món đã qua sử dụng, được vệ sinh, ghi nhận khuyết điểm và phân hạng tình trạng trước khi niêm phong hộp giấy tái chế. Tỷ lệ nhận từng nhóm vật phẩm: Sneaker canvas cổ thấp 40% · Sneaker da phối màu 30% · Sneaker runner retro 20% · Sneaker cổ cao phối màu hiếm 10%. Kèm 01 Free Session Pass và 01 thẻ sưu tầm ngẫu nhiên.":
    "The Classic Sneakers Blindbox contains one verified pre-loved pair from our Curated 2Hand Wardrobe. Not factory-new: every pair is UV-sanitized, flaw-logged, and Cond-graded before sealing in recycled kraft. Drop odds: Low-Top Canvas 40% · Colorblock Leather 30% · Retro Runner 20% · Rare High-Top Colorway 10%. Includes 01 Free Session Pass and 01 random collector card.",
  "Hộp bí ẩn Công nghệ Hiện đại gồm một món đồ 2hand đã kiểm định trong nhóm Mạch Điện Thập Niên 90. Đây không phải hàng nguyên seal: mỗi hộp là một món đã qua sử dụng, được vệ sinh, ghi nhận khuyết điểm và phân hạng tình trạng trước khi niêm phong hộp giấy tái chế. Tỷ lệ nhận từng nhóm vật phẩm: Chuột không dây 40% · Hub USB‑C đa cổng 30% · Tai nghe Bluetooth 20% · Bàn phím cơ mini 10%. Kèm 01 Free Session Pass và 01 thẻ sưu tầm ngẫu nhiên.":
    "The Modern Tech Blindbox contains one verified pre-loved accessory from our Curated Tech line. Not factory-new: every item is tested, UV-sanitized, flaw-logged, and Cond-graded before sealing in recycled kraft. Drop odds: Wireless Mouse 40% · Multi-Port USB-C Hub 30% · Bluetooth Headphones 20% · Compact Mechanical Keyboard 10%. Includes 01 Free Session Pass and 01 random collector card.",

  // CollectorCard3D Mascot Tiers & Back Certificate
  "Cáo Kiểm Định": "Inspector Fox",
  "Kính lúp 12 bước · Hộp Kraft chuẩn": "12-Step Loupe · Standard Kraft Box",
  "Cáo Nhiếp Ảnh 35mm": "35mm Analog Fox",
  "Áo Denim Vintage · Máy film cổ điển": "Vintage Denim · Classic Film Camera",
  "Cáo Đấu Giá Vinyl": "Vinyl Auctioneer Fox",
  "Búa gõ phiên C2C · Bomber di sản": "C2C Gavel · Heritage Bomber",
  "Cáo Lưu Trữ Di Sản": "Heritage Archivist Fox",
  "Vòng lăng kính · Kho báu sưu tầm": "Prism Ring · Rare Vault Finds",
  "Vua Mở Hộp H²H": "H²H Unboxing Sovereign",
  "Áo choàng ngọc trai · Vương miện Secret": "Pearl Cloak · Secret Crown",
  "Chọn 1 trong 5 hạng thẻ linh vật HypeFox": "Select 1 of 5 HypeFox mascot card rarities",
  "Lật về mặt trước thẻ sưu tầm 3D": "Flip to front of 3D collector card",
  "Lật xem chứng nhận kiểm định mặt sau thẻ 3D": "Flip to view 12-step certificate on card back",
  "+1 Vé": "+1 Pass",
  "Chạm để lật": "Tap to flip",
  "Chạm để lật xem mặt sau": "Tap to flip card",
  "Chạm thẻ để xem hồ sơ": "Tap card for dossier",
  "CHỨNG NHẬN HYPEVERIFIED": "HYPEVERIFIED CERTIFICATE",
  "Hồ sơ kiểm định 12 bước & ảnh cận cảnh": "12-step inspection passport & macro photos",
  "Vệ sinh khử khuẩn UV + niêm phong Kraft": "UV sanitization + tamper-proof Kraft seal",
  "Phân bổ ngẫu nhiên xác định bằng SHA-256": "Deterministic SHA-256 rarity allocation",
  "Bảo vệ Escrow 48h & hoàn tiền 7 ngày": "48h Escrow shield & 7-day refund guarantee",
  "Lật mặt trước": "Flip to front",
  "Bộ 64 thẻ may mắn Hype2Hand với lời chúc và thiết kế khác nhau theo độ hiếm.":
    "A set of 64 Hype2Hand Lucky collector cards featuring unique artwork and wishes across five rarity tiers.",

  // All 64 Lucky 64 Collector Card Titles (DB collector_card_templates.title)
  "Mầm Bình Yên": "Seed of Peace",
  "Ánh Dần Nở": "Blooming Light",
  "Con Đường Riêng": "Own Path",
  "Tâm Sáng": "Luminous Heart",
  "Nắng Sau Cơn Mưa": "Sun After Rain",
  "Nhịp Tim Nhẹ": "Gentle Heartbeat",
  "Ngọn Gió Mới": "Fresh Breeze",
  "Bình Minh Tức Thì": "Sudden Dawn",
  "Khoảnh Khắc Tươi": "Bright Moment",
  "Bản Thân Yên Ổn": "Quiet Stillness",
  "Dấu Chân Nhỏ": "Small Footprints",
  "Điều Tốt Đang Về": "Good Things Coming",
  "Chạm Tay Ước Mơ": "Touching Dreams",
  "Làn Gió Dễ Thương": "Kind Wind",
  "Cánh Chim Hơi Ấm": "Warm Wings",
  "Giấc Mơ Thực Dụng": "Grounded Dream",
  "Một Bản Cũ Xinh": "Lovely Old Edition",
  "Ngày Mới Không Vội": "Unhurried New Day",
  "Bông Hoa Kiên Trì": "Steadfast Bloom",
  "Đèn Trong Tim": "Lantern Within",
  "Đường Về Quê": "Road Home",
  "Mặt Trời Lạ Lùng": "Wondrous Sun",
  "Vì Sao Nhỏ": "Little Star",
  "Nhạc Của Mây": "Music of Clouds",
  "Cá Chép Bản Lĩnh": "Brave Koi",
  "Màu Xanh Hy Vọng": "Emerald of Hope",
  "Dáng Đứng Của Gió": "Posture of Wind",
  "Câu Chuyện Màu Sáng": "Bright Story",
  "Túi Tâm Hồn": "Pocket of Soul",
  "Tỏa Sáng Tự Tin": "Radiant Confidence",
  "Mượn Lại Bình Yên": "Borrowed Calm",
  "Rời Bóng Có Nắng": "Out of the Shade",
  "Người Gieo Mầm": "The Sower",
  "Tia Sáng Thần Kỳ": "Wondrous Ray",
  "Về Phía Tích Cực": "Toward the Bright Side",
  "Cuộc Chơi May Mắn": "Lucky Game",
  "Nắng Dưới Làn Tóc": "Sunlight in Hair",
  "Thì Ra Mình Đẹp": "Quietly Radiant",
  "Cơ Hội Đến Chậm": "Patient Chance",
  "Giữ Chỗ Cho Mơ": "Room to Dream",
  "Ngôi Sao Bản Lĩnh": "Resilient Star",
  "Chìa Khóa Mở Đường": "Key to the Way",
  "Chuyến Xe Cuối Ngày": "Last Ride Home",
  "Trái Tim Có Bản Đồ": "Mapped Heart",
  "Cánh Cửa Mỏng Manh": "Delicate Door",
  "Giấc Ngủ Ngọt Ngào": "Sweet Slumber",
  "Cầu Vồng Sau Lạnh": "Rainbow After Chill",
  "Khi Em Dám Tin": "When You Dare Believe",
  "Trạng Thái Bình An": "State of Grace",
  "Con Sóng Không Lo": "Carefree Wave",
  "Phượng Hoàng Nhỏ": "Little Phoenix",
  "Biên Niên Niềm Tin": "Chronicle of Faith",
  "Thả Bóng Mình Ra": "Release Your Shadow",
  "Sức Mạnh Của Dịu Dàng": "Strength of Gentleness",
  "Mặt Trăng Dẫn Đường": "Guiding Moon",
  "Người Hóa Ánh Sáng": "Keeper of Light",
  "Ngọn Lửa Tĩnh Lặng": "Still Flame",
  "Kho Báu Năm Tháng": "Treasure of Years",
  "Vũ Trụ Đang Lắng Nghe": "Listening Universe",
  "Tia Chớp Nhẹ Nhàng": "Gentle Lightning",
  "Màu Hoàng Hôn": "Sunset Hue",
  "Sự Tái Sinh Của Tâm Hồn": "Rebirth of the Soul",
  "Lời Hẹn Với Chính Mình": "Promise to Self",
  "Thời Gian Chọn Đúng": "Perfect Timing",
  "Hạt Sương Vĩnh Hằng": "Eternal Dewdrop",
  "Thánh Thể May Mắn": "Emblem of Fortune",
  "Phúc Hậu Của Lòng Tin": "Blessing of Trust",
  "Điều Vĩ Đại Trong Yên Ổn": "Greatness in Calm",

  // All 64 Lucky 64 Collector Card Wish Messages (DB collector_card_templates.wish_message)
  "Hôm nay, mỗi bước nhỏ của bạn đều đang đưa bạn đến gần điều tốt đẹp.":
    "Today, every small step brings you closer to something wonderful.",
  "Đừng hoảng sợ với tốc độ của mình; nảy mầm cũng cần thời gian.":
    "Don't fear your own pace; even sprouting takes time.",
  "Con đường riêng đáng tin vì ở đó dấu chân vẫn còn nguyên vẹn.":
    "Your own path is trustworthy because your footprints remain intact there.",
  "Một trái tim dịu lại có thể nhìn thấy điều sáng hơn.":
    "A softened heart can see brighter things ahead.",
  "Cơn mưa rồi sẽ qua, còn nắng sẽ nhớ tìm đến bạn.":
    "The rain will pass, and the sunshine will remember to find you.",
  "Nhịp sống chậm lại không nghĩa là bạn đang đứng yên.":
    "Slowing down never means standing still.",
  "Tết này và mọi ngày sau, hãy để gió mới khơi thông đám mây.":
    "This season and every day after, let a fresh breeze clear the clouds.",
  "Bình minh không hứa điều lớn; nó chỉ hứa bạn có thể bắt đầu lại.":
    "Dawn doesn't promise grand miracles; it simply promises you can begin again.",
  "Hãy lưu giữ khoảnh khắc đang ấm và chia nó cho một người.":
    "Keep the warm moment close and share it with someone dear.",
  "Bạn không cần hoàn hảo để xứng đáng có một ngày an ổn.":
    "You don't need to be perfect to deserve a peaceful day.",
  "Dấu chân nhỏ hôm nay có thể trở thành con đường lớn mai sau.":
    "Today's small footprints can become tomorrow's wide road.",
  "Điều tốt đẹp không bao giờ đến muộn; nó đến đúng lúc bạn sẵn sàng.":
    "Good things never arrive late; they arrive right when you are ready.",
  "Ước mơ chỉ cần hai bàn tay cùng tin vào nó.":
    "A dream only needs two hands willing to believe in it.",
  "Lòng tốt là một thứ may mắn luôn mang theo được.":
    "Kindness is a form of good fortune you can always carry.",
  "Sự ấm áp không nhất thiết đến từ lửa mà từ cách ta nhìn nhau.":
    "Warmth doesn't have to come from fire—it comes from how we see each other.",
  "Giấc mơ thực tế cũng là giấc mơ, miễn nó vẫn khiến bạn muốn lớn lên.":
    "A practical dream is still a dream, so long as it makes you want to grow.",
  "Trò chuyện với quá khứ nhưng đừng quên mua vé cho tương lai.":
    "Converse with the past, but never forget to buy a ticket for the future.",
  "Ngày mới hãy đi nhẹ, để thấy đời vẫn có màu.":
    "Walk lightly into the new day and notice how vivid life still is.",
  "Kiên trì là khi hoa nở không làm ầm ĩ mà chỉ tiếp tục sống.":
    "Perseverance is how a flower blooms quietly—simply by continuing to live.",
  "Ngọn đèn trong tim không bao giờ cần thành phố để sáng.":
    "The lantern in your heart never needs a city to shine.",
  "Về nhà trong lòng mình, bạn sẽ không bao giờ lạc.":
    "Come home to yourself, and you will never be lost.",
  "Mặt trời có thể trễ nhưng ánh sáng chưa từng quên bạn.":
    "The sun may linger, yet light has never forgotten you.",
  "Cứ là vì sao nhỏ; trong bóng tối vẫn có người cần bạn lấp lánh.":
    "Just be a little star; someone in the dark still needs your sparkle.",
  "Mây cũng biết đổi nhạc, vì sao bạn không cho mình một sáng tác mới.":
    "Even the clouds change their tune—why not compose something new for yourself?",
  "Tính bền bỉ thắng mọi may rủi trong cuộc đời.":
    "Steadiness outlasts every turn of luck in life.",
  "Xanh hy vọng không phai chỉ vì một ngày xám.":
    "The green of hope never fades over a single gray day.",
  "Gió thổi không báo trước, nhưng dáng đứng có thể dịu dàng.":
    "The wind blows unannounced, yet your stance can stay graceful.",
  "Mỗi câu chuyện đều đáng kể nếu bạn kể bằng sự chân thật.":
    "Every story matters when told with honesty.",
  "Tâm hồn không có túi nhưng luôn chứa đủ điều thân thương.":
    "The soul has no pockets, yet it always holds everything dear.",
  "Tự tin bắt đầu khi bạn thôi xin phép người khác để là chính mình.":
    "Confidence begins the moment you stop asking permission to be yourself.",
  "Bình yên có thể mượn một lát nhưng phải tự nuôi nó mỗi ngày.":
    "Calm can be borrowed for a moment, but must be tended each day.",
  "Khi bóng tối rút lui, ánh nắng không ồn ào mà tự tới.":
    "When shadows retreat, sunlight arrives without making a sound.",
  "Hạt mầm nhỏ nhất cũng mang được cả một khu rừng.":
    "Even the tiniest seed carries an entire forest within.",
  "Tia sáng thần kỳ đôi khi chính là một câu hỏi đúng.":
    "A wondrous beam of light is sometimes simply the right question.",
  "Điều tích cực không hại; nó khiến bạn có thêm đường.":
    "Positivity never harms; it opens another path forward.",
  "May mắn ủng hộ người không ngần ngại thử lại.":
    "Luck favors those unafraid to try once more.",
  "Nắng dưới tóc là cách thế giới nhắc bạn bạn đang được yêu thương.":
    "Sunlight touching your hair is the world's quiet reminder that you are loved.",
  "Bạn đẹp nhất trong khoảnh khắc biết mình đủ.":
    "You shine brightest in the moment you know you are enough.",
  "Cơ hội đôi khi đến chậm vì nó đang chuẩn bị sân khấu đúng.":
    "Opportunity sometimes arrives late because it is setting the right stage.",
  "Mơ vừa đủ xa để thấy, vừa đủ gần để bắt đầu.":
    "Dream far enough to see ahead, yet close enough to begin.",
  "Bản lĩnh là phép màu của những người chịu đứng dậy sau rơi.":
    "Courage is the quiet magic of those who rise again after falling.",
  "Chìa khóa của cánh cửa mới có thể nằm trong câu chuyện cũ.":
    "The key to a new door may already rest inside an old story.",
  "Cuối ngày, nhịp xe vẫn sẽ đưa bạn về một điều đáng trông đợi.":
    "At day's end, the last ride still carries you toward something worth awaiting.",
  "Trái tim có bản đồ riêng; hãy tin các điểm dừng của nó.":
    "The heart holds its own map; trust the stops along its way.",
  "Cánh cửa mỏng manh vẫn mở nếu bạn có can đảm gõ.":
    "Even a delicate door opens when you have the courage to knock.",
  "Giấc ngủ là cách cơ thể ôm lấy những điều chưa thành lời.":
    "Sleep is how the body holds everything left unspoken.",
  "Cầu vồng không giận khi trời lạnh; nó chỉ chờ đúng lúc.":
    "A rainbow never resents the chill; it simply waits for the right moment.",
  "Niềm tin bắt đầu khi một người vẫn tin mình sau khi trời tối.":
    "Faith begins when you still believe in yourself after nightfall.",
  "Bình an là trạng thái có thể nuôi, không cần mua.":
    "Peace is a state you can cultivate—never something you have to buy.",
  "Con sóng không lo biển mênh mông; nó chỉ đủ sức trong một nhịp.":
    "A wave never frets over the vast ocean; it gives its all to one rhythm.",
  "Phượng hoàng không quay lại nguyên vẹn; nó trở thành một bản thân rực rỡ hơn.":
    "The phoenix never returns unchanged; it rises more radiant than before.",
  "Niềm tin không viết thành kịch bản mà thành từng trang vượt qua.":
    "Belief isn't written as a script—it's written page by page as you endure.",
  "Khi bạn thả bóng mình ra, thế giới mới thấy bạn là ai.":
    "Only when you step out of your shadow does the world see who you truly are.",
  "Dịu dàng cũng là sức mạnh vì nó không đập tan mà giữ lại.":
    "Gentleness is strength too—it preserves instead of breaking.",
  "Đêm không đen khi mặt trăng còn nhớ dẫn đường.":
    "Night is never pitch-black while the moon still remembers to guide you.",
  "Người hóa ánh sáng trước hết đã tự nhận ra mình đang cháy.":
    "Those who become light first realized the spark already burning within.",
  "Ngọn lửa tĩnh lặng đủ sức nấu chín ước mơ.":
    "A quiet flame holds enough warmth to bring any dream to life.",
  "Kho báu nằm trong năm tháng bạn không buông.":
    "The real treasure lives in the years you refused to let go.",
  "Vũ trụ lắng nghe nhưng đôi khi mong bạn nói với chính mình trước.":
    "The universe listens, though sometimes it hopes you speak kindly to yourself first.",
  "Tia chớp nhanh qua mà để lại một khoảnh khắc không ai quên.":
    "Lightning passes in an instant yet leaves an unforgettable spark.",
  "Hoàng hôn không kết thúc, nó chỉ trao cho đêm một lời chào.":
    "Sunset isn't an ending—it simply greets the night.",
  "Tâm hồn tái sinh mỗi lần bạn chọn tha thứ cho chính mình.":
    "The soul is reborn every time you choose to forgive yourself.",
  "Lời hẹn với mình là lời hứa an toàn nhất.":
    "A promise made to yourself is the safest vow of all.",
  "Thời gian chưa bao giờ sai người; nó chỉ giúp người ta đủ chín.":
    "Time never picks the wrong person; it simply lets us grow ready.",
  "Hạt sương nhỏ nhưng mang đầy trời mây trong mình.":
    "A tiny dewdrop still reflects the entire sky and clouds within.",
  "May mắn gặp người biết giữ trọn điều mình nhận.":
    "Fortune stays with those who cherish what they receive.",
  "Lòng tin có thể gieo phúc, không chỉ mong phước.":
    "Trust plants its own blessings rather than waiting for luck alone.",
  "Trong yên ổn có những điều vĩ đại đang lớn lên bằng sự bền lâu.":
    "Within quiet stillness, great things grow through steady patience.",

  // =========================================================================
  // 4. Auctions Lobby, 3D Ring Carousel & Entered Room Theater
  // =========================================================================
  "Sảnh vòng xoay đấu giá": "3D Auction Lobby",
  "Sảnh vòng xoay": "Auction Lobby",
  "Đấu giá tuần tự theo lô · Chọn phòng trên vòng xoay 3D":
    "Sequential-lot auctions · Browse rooms on the 3D carousel ring",
  "Sảnh phòng đấu giá đồ sưu tầm": "Collectibles Auction Lobby",
  "Kéo xoay vòng 3D để xem trước các phòng đấu giá đang mở, chọn phòng phù hợp rồi bấm vào phòng riêng để xem toàn bộ 4 lô, mở cổng vé và trả giá trực tiếp.":
    "Drag the 3D carousel ring to preview open auction rooms, then enter any room to inspect all 4 lots, unlock your ticket gate, and bid live.",
  "Kéo xoay vòng 3D để xem trước các phòng đấu giá đang mở, chọn phòng phù hợp rồi bấm vào phòng riêng để mở cổng vé và trả giá trực tiếp.":
    "Drag the 3D carousel ring to preview open rooms, then enter a room to unlock your ticket gate and bid live.",
  "Hiện chưa có phòng đấu giá nào đang mở.": "No auction rooms are currently open.",
  "Vòng xoay 3D chọn phòng đấu giá": "3D auction room selector ring",
  "Kéo ngang hoặc dùng phím mũi tên trái phải để điều chỉnh vòng chọn phòng đấu giá, nhấn Enter để vào phòng":
    "Drag horizontally or use left/right arrow keys to rotate the 3D auction ring, press Enter to enter the room",
  "Xoay sang phòng trước": "Rotate to previous room",
  "Xoay sang phòng tiếp theo": "Rotate to next room",
  "Chọn nhanh phòng đấu giá": "Select auction room",
  "Gốm & Di sản": "Ceramics & Heritage",
  "Cổ vật gốm men lam, trang sức bạc & đồ sưu tầm độc bản":
    "Blue-glaze ceramics, sterling silver & heirloom finds",
  "Máy ảnh Film 35mm": "35mm Film Cameras",
  "Body máy ảnh cơ, ống kính vintage & phụ kiện nhiếp ảnh":
    "Mechanical bodies, vintage lenses & analog photo gear",
  "Máy chơi game cầm tay, bàn phím cơ & thiết bị âm thanh cổ":
    "Retro handhelds, mechanical keyboards & classic audio",
  "Giày sneaker cổ điển, áo khoác vintage đã vệ sinh khử khuẩn UV":
    "Classic sneakers & vintage jackets UV-sanitized & verified",
  "Đồng hồ & Phụ kiện": "Watches & Accessories",
  "Đồng hồ kim cổ điển, kính gọng và túi da kiểm định 12 bước":
    "Classic analog watches, frames & 12-step leather bags",
  "Đồ sưu tầm tuyển chọn": "Curated Collectibles",
  "Cọc vào phòng": "Room Deposit",
  "Hoàn cọc 100% nếu không thắng · Escrow 48h":
    "100% deposit refund if outbid · 48h Escrow",
  "Phòng đấu giá đồ sưu tầm": "Collectibles Auction Room",
  "Bốn lô đồ sưu tầm được đấu lần lượt. Người tham gia cọc vào phòng, cọc được hoàn sau khi phòng kết thúc; người thắng mỗi lô cọc sản phẩm trước khi phòng mở lô tiếp theo.":
    "Four curated collectible lots auctioned sequentially. Participants place a refundable room entry deposit; each lot winner confirms their lot deposit before the room advances to the next lot.",
  "Đang đấu trực tiếp": "Live Bidding",
  "Phiên đã kết thúc": "Session Ended",
  "Phòng sắp mở": "Opening Soon",
  "Chuyển nhanh sang phòng đấu giá khác": "Switch to another auction room",
  "Đã mở cổng vé": "Entry Unlocked",
  "Danh sách 4 lô sản phẩm trong phòng đấu giá": "List of 4 sequential lots in this auction room",
  "Đang đấu": "Live",
  "Đã chốt": "Sold",
  "Đã kết": "Ended",
  "Hết lượt": "Ended",
  "Chờ": "Queued",
  "Đang chờ lượt": "Awaiting Turn",
  "Đang xem trước": "Previewing",
  "Phóng to ảnh sản phẩm để kiểm tra chi tiết": "Zoom lot photo to inspect details",
  "Soi chi tiết": "Zoom Inspect",
  "Chưa có lô đang mở": "No active lot yet",
  "Sản phẩm độc bản được kiểm định kỹ tình trạng trước khi đưa lên sàn.":
    "One-of-a-kind collectible thoroughly inspected and Cond-graded before listing.",
  "Tình trạng": "Condition",
  "12 bước QR": "12-Step QR",
  "Người ký gửi:": "Consigned by:",
  "Người đăng bán:": "Listed by:",
  "Giá dẫn đầu hiện tại": "Current Leading Bid",
  "Giá khởi điểm": "Starting Bid",
  "Bước giá tối thiểu:": "Min increment:",
  "Đếm ngược hồi gõ": "Hammer Countdown",
  "Đã chốt búa": "Hammer Down · Sold",
  "Chuyển sang lô tiếp theo": "Advancing to next lot",
  "Đã hết lượt": "Lot Ended",
  "Chờ mở lượt": "Waiting to Open",
  "Đặt tối thiểu": "Place Min Bid",
  "Đặt giá tối thiểu": "Place Min Bid",
  "+1 bước": "+1 step",
  "+2 bước": "+2 steps",
  "Tham gia trả giá minh bạch": "Transparent Live Bidding",
  "Đăng nhập để tham gia phòng": "Sign In to Enter Room",
  "Mở khóa quyền trả giá": "Unlock Bidding Access",
  "1. Nạp nhanh 200.000₫ vào Ví H²H": "1. Top Up 200,000₫ to H²H Wallet",
  "Đang nạp ví…": "Topping up wallet…",
  "Đang mở phòng…": "Unlocking room…",
  "Dùng 01 Free Pass · Mở khóa ngay": "Use 01 Free Pass · Unlock Now",
  "Chọn mức trả giá nhanh:": "Bid increments:",
  "● Sẵn sàng trả giá": "● Ready to Bid",
  "Mọi lượt trả giá đã xác nhận không thể rút lại. Hệ thống tự động chặn người bán tự đẩy giá.":
    "All confirmed bids are binding and cannot be retracted. Anti-shill safeguards automatically block self-bidding.",
  "Phiên đấu giá đã khép lại": "Auction Session Closed",
  "Bạn đã giữ chỗ hợp lệ trong phòng": "Your Seat in This Room Is Confirmed",
  "Cảm ơn bạn đã tham gia phiên đấu giá. Nếu không thắng lô nào, bạn có thể rút lại 100% tiền cọc ngay bên dưới.":
    "Thank you for joining this auction. If you did not win any lot, claim your 100% deposit refund below.",
  "+ Nạp demo 200k": "+ Top-up 200k Demo",
  "Thanh toán bảo vệ Escrow 48h · Hoàn tiền 7 ngày nếu phát hiện lỗi ẩn.":
    "48h Escrow payment protection · 7-day refund for undisclosed defects.",
  "Đóng ảnh phóng to": "Close zoomed photo",
  "Đang tải phòng đấu giá…": "Loading auction rooms…",
  "Quay lại sảnh phòng": "Back to Lobby",
  "Lịch sử gõ búa & trả giá": "Hammer & Bid History",
  "Chưa có lượt trả giá nào cho lô hiện tại.": "No bids placed on this lot yet.",
  "Đã kiểm định bởi H²H": "Verified by H²H",
  "Mở cổng vé bằng Free Pass": "Unlock with Free Pass",
  "Mở cổng bằng cọc ví": "Unlock with Wallet Deposit",
  "Ví H²H của bạn": "Your H²H Wallet",
  "Đã dùng 01 Free Session Pass — quyền trả giá trong phòng đã được mở khóa.":
    "01 Free Session Pass redeemed — live bidding access unlocked for this room.",
  "Không thể mở cổng vé vào phòng.": "Unable to unlock auction room entry.",
  "Đặt giá không thành công.": "Unable to place bid.",
  "Đã nạp thêm 200.000₫ demo vào Ví H²H.": "Added 200,000₫ demo balance to H²H Wallet.",
  "Không thể nạp ví.": "Unable to top up wallet.",
  "Tiền cọc vào phòng đã được hoàn trước đó.": "Your room entry deposit was already refunded.",
  "Không thể hoàn cọc phiên.": "Unable to refund session deposit.",

  // =========================================================================
  // 5. Marketplace Page & Categories & Reviews
  // =========================================================================
  "Sàn đồ cũ đã kiểm định": "Verified Secondhand Marketplace",
  "Chọn đúng món độc bản với tồn kho thực tế, ảnh soi khuyết điểm cận cảnh và đánh giá khóa riêng cho người đã mua.":
    "Pick one-of-a-kind finds with real stock counts, macro flaw photos, and verified-buyer-only reviews.",
  "Hơn 200 món đồ tuyển chọn đã đo kích thước thật, chụp ảnh lỗi thực tế và bảo vệ thanh toán Escrow 48 giờ.":
    "200+ curated finds with true measurements, disclosed flaw photos, and 48-hour Escrow protection.",
  "Tìm kiếm và lọc sản phẩm sàn đồ cũ": "Search and filter secondhand marketplace items",
  "Tìm sản phẩm trên sàn đồ cũ": "Search items on the marketplace",
  "Tìm áo khoác vintage, máy ảnh film, gốm sứ, đồng hồ cổ…":
    "Search vintage jackets, film cameras, ceramics, vintage watches…",
  "Tìm tên sản phẩm, mã hàng, chất liệu…": "Search item name, SKU, material…",
  "Sắp xếp:": "Sort:",
  "Sắp xếp sản phẩm": "Sort items",
  "Mới nhất": "Newest",
  "Giá thấp đến cao": "Price: Low to High",
  "Giá cao đến thấp": "Price: High to Low",
  "Đánh giá cao nhất": "Highest Rated",
  "Bộ lọc": "Filters",
  "Xóa lọc": "Clear Filters",
  "Xóa bộ lọc": "Clear Filters",
  "Lọc nâng cao": "Advanced Filters",
  "Cuộn danh mục sang trái": "Scroll categories left",
  "Cuộn danh mục sang phải": "Scroll categories right",
  "Lọc theo danh mục": "Filter by category",
  "Tất cả": "All",
  "Thu gọn": "Collapse",
  "Mọi tình trạng": "All Conditions",
  "Đồ Tái chế": "Upcycled",
  "Mọi giá": "All Prices",
  "Chỉ hiện hàng còn sẵn": "In-stock items only",
  "Không tìm thấy sản phẩm khớp bộ lọc hiện tại.":
    "No items match your current filters.",
  "Thử mở rộng khoảng giá, chuyển sang “Mọi tình trạng” hoặc xóa từ khóa tìm kiếm.":
    "Try broadening your price range, switching to “All Conditions”, or clearing your search query.",
  "Đặt lại toàn bộ bộ lọc": "Reset All Filters",
  "Freeship > 500k": "Free Ship > 500k",
  "Giỏ": "Cart",
  "+ Giỏ": "+ Cart",
  "Đã thêm": "Added",
  "Hết hàng": "Sold Out",
  "Hiện đã hết hàng": "Currently Out of Stock",
  "Trang trước": "Previous",
  "Trang sau": "Next",
  "HypeVerified 12 bước": "12-Step HypeVerified",
  "Đóng chi tiết sản phẩm": "Close item details",
  "Phóng to ảnh sản phẩm": "Zoom product photo",
  "Thông tin chi tiết và đánh giá sản phẩm": "Item details and verified buyer reviews",
  "Mô tả & Khuyết điểm": "Details & Flaw Log",
  "Mô tả & tình trạng": "Description & Condition",
  "Công khai khuyết điểm thực tế": "Upfront Flaw Disclosure",
  "Phụ kiện đi kèm": "Included Items",
  "Đánh giá người mua đã xác thực": "Verified Buyer Reviews",
  "Đánh giá từ người mua": "Buyer Reviews",
  "Chưa có": "None yet",
  "Chưa có đánh giá nào.": "No reviews yet.",
  "Gửi đánh giá (chỉ mở cho tài khoản đã mua sản phẩm này)":
    "Write a review (verified purchasers only)",
  "Chọn số sao": "Select star rating",
  "Nhận xét về tình trạng thực tế và đóng gói…":
    "Share notes on actual condition and packaging…",
  "Đang gửi…": "Submitting…",
  "Gửi đánh giá xác thực": "Submit Verified Review",
  "Gửi đánh giá": "Submit Review",
  "Đăng nhập bằng tài khoản đã mua sản phẩm để gửi đánh giá.":
    "Sign in with a verified purchaser account to post a review.",
  "Đánh giá cần ít nhất 2 ký tự hiển thị.": "Review must contain at least 2 characters.",
  "Đã ghi nhận đánh giá xác thực người mua.": "Your verified buyer review has been posted.",
  "Không thể gửi đánh giá.": "Unable to submit review.",
  "Mua ngay": "Buy Now",
  "Đang tải sàn đồ cũ…": "Loading marketplace…",
  "Tái chế": "Upcycled",
  "Tái chế · 9/10": "Upcycled · 9/10",
  "Mới · 10/10": "New · 10/10",
  "Đồ cũ tuyển chọn": "Curated Secondhand",
  "Đã vệ sinh và kiểm định trước khi đăng bán.":
    "Sanitized and 12-step verified prior to listing.",

  // Category Full Names & Short Pills
  "Công nghệ & Máy game Retro cũ": "Retro Tech & Consoles",
  "Gốm sứ & Decor tái chế": "Ceramics & Upcycled Decor",
  "Hộp Kỷ vật, Phong thủy & Quà tái sinh": "Keepsakes & Reborn Gifts",
  "Phụ kiện Thú cưng tái chế xanh": "Eco Pet Accessories",
  "Sách cũ, Cassette & Văn hóa phẩm": "Used Books, Cassettes & Print",
  "Thời trang Vintage & Streetwear 2Hand": "Vintage & Streetwear 2Hand",
  "Trang sức cũ & Tái chế": "Vintage & Upcycled Jewelry",
  "Túi & Phụ kiện Denim / Da tái chế": "Upcycled Denim & Leather Bags",
  "Đồ chơi cũ & Mô hình Retro": "Retro Toys & Figures",
  "Đồng hồ, Kính mắt & Phụ kiện cổ": "Vintage Watches & Eyewear",
  "Gốm & Decor": "Ceramics & Decor",
  "Kỷ vật & Quà": "Keepsakes & Gifts",
  "Thú cưng": "Pet Gear",
  "Sách & Cassette": "Books & Cassettes",
  "Trang sức": "Jewelry",
  "Túi Denim / Da": "Denim & Leather Bags",
  "Đồ chơi Retro": "Retro Toys",
  "Đồng hồ & Kính": "Watches & Eyewear",

  // Verified Buyer Reviews (DB recommerce_reviews.comment)
  "Đóng gói kỹ, đúng mô tả và tình trạng như ảnh. Sẽ quay lại mua tiếp.":
    "Carefully packed, exactly as described and pictured. Will definitely buy again.",
  "Món đồ đẹp hơn mong đợi, chỉ có một vết xước nhỏ đúng như phần khuyết điểm.":
    "Even nicer in person than expected, with only the tiny scratch transparently shown in the flaw log.",
  "Giao nhanh, hồ sơ kiểm định rõ ràng. Đáng tiền trong tầm giá.":
    "Fast shipping and super clear inspection passport. Great value for the price.",

  // =========================================================================
  // 6. Journal Page, Masthead, Reader Modal, All 5 DB Posts & 3 DB Comments
  // =========================================================================
  "HÀ NỘI": "HANOI",
  "HÀ NỘI · 2026 ·": "HANOI · 2026 ·",
  "ẤN PHẨM CHUYÊN SÂU": "IN-DEPTH ISSUES",
  "Chuyện đồ cũ & chuẩn kiểm định.": "Thrift Stories & Verification Standards.",
  "Chuyện đồ cũ và quy trình kiểm định": "Thrift Stories & Verification Standards",
  "Hồ sơ biên tập về thang chấm điểm Cond 12 bước, quy trình đóng gói không rác nhựa và nghệ thuật định giá đấu giá tuần tự.":
    "Editorial dispatches on our 12-step Cond grading scale, zero-plastic kraft packaging, and the craft of sequential collectible auctions.",
  "Tất cả ấn phẩm": "All Issues",
  "Kiểm định Cond": "Cond Grading",
  "Bền vững": "Sustainability",
  "Đấu giá C2C": "C2C Auctions",
  "Sưu tầm & Blindbox": "Collecting & Blindbox",
  "Lọc chuyên mục tạp chí": "Filter editorial topics",
  "Đã theo dõi số mới": "Subscribed to Issues",
  "Đăng ký nhận số mới": "Subscribe to New Issues",
  "Hiện chưa có bài viết nào trong chuyên mục này.":
    "No editorial stories in this category yet.",
  "Ban Biên Tập H²H": "H²H Editorial Desk",
  "Ban Biên Tập Hype2Hand": "Hype2Hand Editorial Desk",
  "Đọc bài tiêu điểm": "Read Cover Story",
  "Đọc trọn bài": "Read Full Story",
  "Đọc trọn bài viết": "Read Full Story",
  "Đọc ngay": "Read Story",
  "Thảo luận": "Discussions",
  "Ấn phẩm 2026": "2026 Issue",
  "Đóng trình đọc bài viết": "Close article reader",
  "Thích bài viết": "Like Story",
  "Chưa có bình luận nào. Hãy chia sẻ góc nhìn của bạn về chủ đề này.":
    "No comments yet. Share your thoughts on this topic.",
  "Viết bình luận": "Write a comment",
  "Chia sẻ nhận xét hoặc câu hỏi của bạn…": "Share your thoughts or questions…",
  "Gửi": "Post",
  "Không tải được bình luận.": "Unable to load comments.",
  "Đăng nhập để thích bài viết.": "Sign in to like this story.",
  "Không thể cập nhật lượt thích.": "Unable to update like.",
  "Đăng nhập để đăng ký nhận bài mới.": "Sign in to subscribe to new issues.",
  "Không thể cập nhật đăng ký.": "Unable to update subscription.",
  "Đăng nhập để gửi bình luận.": "Sign in to post a comment.",
  "Bình luận cần ít nhất 2 ký tự hiển thị.": "Comment must be at least 2 characters.",
  "Không thể gửi bình luận.": "Unable to post comment.",

  // All 5 Journal Posts (DB journal_posts.title & body)
  "Cond 9/10 nghĩa là gì?": "What Does Cond 9/10 Really Mean?",
  "Cond là thang điểm tình trạng được H²H dùng để mô tả món đồ cũ. Điểm càng cao thì hao mòn càng ít. Mỗi tin đăng đều kèm ảnh thật, mô tả khuyết điểm và số đo thực tế để người mua so sánh trước khi quyết định.":
    "Cond is the condition grading scale H²H uses to describe pre-loved pieces. The higher the score, the lighter the wear. Every listing includes real studio photos, a transparent flaw log, and verified physical measurements so buyers can decide with complete clarity.",
  "Đóng gói một món đồ cũ mà không tạo thêm rác":
    "Packaging a Secondhand Find Without Creating Extra Waste",
  "H²H dùng hộp kraft tái chế, giấy gói từ tồn kho và tem niêm phong có mã kiểm định. Mục tiêu là bảo vệ món đồ trên đường vận chuyển mà vẫn giữ số lớp vật liệu ở mức tối thiểu.":
    "H²H uses 100% recycled kraft cartons, deadstock wrapping paper, and tamper-evident QR verification seals. Our goal is to keep every piece protected in transit while minimizing packaging layers and eliminating single-use plastic.",
  "Đấu giá tuần tự: vì sao mỗi lô chỉ mở một lần?":
    "Sequential Auctions: Why Every Lot Opens Only Once",
  "Phòng đấu giá H²H mở từng lô theo thứ tự. Người thắng lô trước hoàn tất cọc sản phẩm rồi phòng mới chuyển sang lô kế tiếp. Cách làm này giữ nhịp phiên rõ ràng và tránh việc người mua phải theo dõi quá nhiều lô cùng lúc.":
    "H²H auction rooms open one lot at a time in sequence. Once the winning bidder settles the lot deposit, the room advances cleanly to the next lot—keeping the floor focused so collectors never have to juggle competing timers at once.",
  "Bên trong một hộp Blindbox H²H có gì?": "What's Inside an H²H Curated Blindbox?",
  "Mỗi hộp là một món đồ cũ hoặc tái chế đã được phân hạng, vệ sinh và niêm phong. Tỷ lệ nhận từng nhóm vật phẩm được công bố ngay trên trang sản phẩm, và mọi hộp đều có thẻ kiểm định đi kèm.":
    "Every box holds a Cond-graded, UV-sanitized pre-loved or upcycled find sealed in recycled kraft. Drop odds for every product tier are disclosed upfront on the storefront, and every box arrives with a verification passport and Lucky 64 card.",
  "Chuyện đồ cũ: chiếc áo khoác đi qua ba vòng đời":
    "Thrift Chronicles: The Workwear Jacket Across Three Lifetimes",
  "Một chiếc áo workwear cũ có thể đi từ tủ đồ của người đầu tiên, qua xưởng kiểm định H²H, đến tủ đồ của người thứ hai. Điều làm nên khác biệt không phải tuổi món đồ mà là hồ sơ kiểm định đi kèm: tình trạng, số đo, khuyết điểm và cách vệ sinh.":
    "A vintage workwear jacket can travel from its first owner's closet, through the H²H verification lab, and into its next life. What sets it apart isn't its age—it's the complete inspection dossier accompanying it: condition grade, true measurements, flaw notes, and sanitization history.",

  // All 3 Journal Comments (DB journal_comments.body)
  "Bài viết rất rõ, mình thích cách H²H công khai khuyết điểm thay vì che đi.":
    "Super clear breakdown—I love how H²H discloses flaws upfront instead of hiding them.",
  "Đọc xong mới hiểu vì sao nên xem kỹ phần Cond và ảnh thật trước khi mua.":
    "Reading this really showed why checking the Cond grade and macro photos matters before buying.",
  "Mong có thêm bài về cách bảo quản đồ vintage sau khi nhận hàng.":
    "Would love a follow-up guide on caring for vintage pieces once they arrive!",

  // =========================================================================
  // 7. PoliciesCenter & TrustShield3DStage (100% Complete Coverage)
  // =========================================================================
  "HYPE2HAND TRUST & SAFETY · NĐ 117/2025 · LUẬT 91/2025":
    "HYPE2HAND TRUST & SAFETY · DECREE 117/2025 · LAW 91/2025",
  "An toàn giao dịch, kiểm định 12 bước & bảo chứng 3D minh bạch.":
    "Transaction safety, 12-step verification & interactive 3D assurance.",
  "Mọi đơn hàng Blindbox B2C, Sàn đồ cũ và Phòng đấu giá C2C đều vận hành dưới cùng một lá chắn bảo vệ: khóa tiền Escrow 48 giờ, công khai lỗi thực tế và hoàn 100% khi sai cam kết.":
    "Every B2C Blindbox, Marketplace order, and C2C Auction runs under one unified shield: 48-hour Escrow hold, upfront flaw disclosure, and 100% refund when promises aren't met.",
  "Khám phá sàn đồ cũ": "Explore Marketplace",
  "Mục lục chính sách an toàn": "Trust & safety sections",
  "Bốn cam kết cốt lõi": "Four core trust pillars",
  "Escrow 48h & Phí": "48h Escrow & Fees",
  "Kiểm định 12 bước": "12-Step Inspection",
  "Thang chấm Cond": "Cond Grading Scale",
  "Hoàn tiền & Tranh chấp": "Refunds & Disputes",
  "Bảo mật & Pháp lý": "Security & Legal",
  "Hỏi đáp nhanh": "FAQ",

  // TrustShield3DStage
  "3D Vault · Khóa bảo chứng 48h": "3D Vault · 48h Escrow Shield",
  "Tạm giữ tiền an toàn cho tới khi đối chiếu thực tế.":
    "Funds stay safely locked until you inspect the physical item.",
  "Quét UV 12 bước": "12-Step UV Scan",
  "3D Scanner · HypeVerified UV-C": "3D Scanner · HypeVerified UV-C",
  "Soi lỗi cận cảnh, vệ sinh khử khuẩn & gắn QR Passport.":
    "Close-up flaw check, UV-C sanitization & QR Passport sealing.",
  "Mã hóa 91/2025": "91/2025 Cipher",
  "3D Cipher · PBKDF2-SHA256 & TLS": "3D Cipher · PBKDF2-SHA256 & TLS",
  "Bảo vệ dữ liệu cá nhân & chống gian lận đấu giá.":
    "Personal data encryption & anti-shill auction integrity.",
  "Đặt lại góc xoay khiên 3D": "Reset 3D shield camera angle",
  "Linh vật HypeFox kiểm định 12 bước": "HypeFox 12-step verification mascot",
  "Mô hình khiên bảo mật Escrow 3D xoay 360 độ": "Interactive 360-degree 3D Escrow security shield",
  "Chế độ hiển thị khiên 3D": "3D shield visualization mode",
  "Kéo xoay 360°": "Drag 360°",

  // Trust KPIs
  "48 Giờ": "48 Hours",
  "Tạm giữ tiền Escrow": "Escrow Funds Hold",
  "Tiền đơn C2C & đấu giá được khóa an toàn để bạn đối chiếu hàng thực tế trước khi giải ngân.":
    "C2C and auction funds remain locked until you inspect your item in person.",
  "12 Bước": "12 Steps",
  "Kiểm định & QR Passport": "Inspection & QR Passport",
  "Đo số đo thật, soi lỗi cận cảnh, vệ sinh khử khuẩn UV và gắn tem niêm phong định danh.":
    "True measurements, macro flaw checks, UV sanitization & tamper-proof QR seal.",
  "7 Ngày": "7 Days",
  "Hoàn tiền 100% lỗi ẩn": "100% Hidden-Flaw Refund",
  "Áp dụng cho Blindbox B2C nếu phát hiện vết rách, ố hoặc hỏng kỹ thuật chưa công khai.":
    "Applies to B2C Blindboxes if undisclosed tears, stains, or defects are found.",
  "Khấu trừ thuế minh bạch": "Transparent Tax Withholding",
  "Tự động kê khai & khấu trừ thuế người bán đúng quy định Nghị định 117/2025/NĐ-CP.":
    "Automatic seller tax filing & 1.5% withholding under Decree 117/2025/ND-CP.",

  // Escrow 4-Step Flow
  "Cơ chế bảo chứng dòng tiền": "Escrow Flow & Fee Architecture",
  "Quy trình thanh toán & Escrow 48 giờ tương tác":
    "Interactive 48-Hour Payment & Escrow Flow",
  "Bấm chọn từng bước để xem trực quan 3D ai đang giữ tiền cùng quyền lợi của người mua & người bán.":
    "Select each step to visualize in 3D who holds the funds alongside buyer & seller safeguards.",
  "Các bước thanh toán Escrow": "Escrow payment steps",
  "Xác nhận đơn & niêm phong": "Order Confirmed & Sealed",
  "Hệ thống Hype2Hand": "Hype2Hand System",
  "Niêm phong hộp Kraft & tem QR định danh": "Kraft box sealing & QR passport tag",
  "Xem đủ ảnh lỗi thực tế, điểm Cond và phí vận chuyển (miễn phí từ 500.001₫).":
    "Review full flaw photos, Cond grade, and shipping fee (free above 500,000₫).",
  "Đóng gói bằng hộp Kraft tái chế, giữ nguyên tem QR niêm phong trước khi giao vận chuyển.":
    "Pack in recycled Kraft boxes and preserve the tamper-evident QR seal prior to carrier pickup.",
  "Người mua chọn Ví H²H, COD hoặc VietQR. Hệ thống khóa số lượng tồn kho theo phiên để tránh đặt trùng món độc bản.":
    "Buyers choose H²H Wallet, COD, or VietQR. Inventory locks atomically to prevent double-purchasing one-of-a-kind finds.",
  "Khóa tiền trong kho Escrow": "Funds Locked in Escrow Vault",
  "Tài khoản bảo chứng Escrow": "Escrow Vault Account",
  "Bảo chứng dòng tiền & đấu giá minh bạch": "Protected payment custody & fair bidding",
  "Người bán chưa thể rút tiền khi hàng còn đang vận chuyển — loại bỏ rủi ro ôm tiền.":
    "Sellers cannot withdraw funds while items are in transit—eliminating non-delivery risk.",
  "Được đảm bảo người mua đã thanh toán/đặt cọc hợp lệ trước khi gửi món đồ giá trị cao.":
    "Sellers receive confirmed payment/deposit assurance before dispatching high-value collectibles.",
  "Với đơn Ví H²H & đơn thắng đấu giá C2C, tiền được tách riêng bằng cơ chế row-level locking cho tới khi bàn giao thành công.":
    "For H²H Wallet and C2C winning auction orders, funds are segregated with row-level locking until physical handover succeeds.",
  "48 giờ kiểm tra & đối chiếu QR": "48h Physical & QR Inspection",
  "Người mua kiểm nghiệm thực tế": "Buyer Physical Verification",
  "Đối chiếu tình trạng & số đo thực tế trong 48h":
    "Verify physical condition & measurements within 48h",
  "Quét tem QR Passport đối chiếu hồ sơ 12 bước; có 48 giờ bấm khiếu nại ngay nếu sai mô tả.":
    "Scan the QR Passport to match the 12-step report; file an instant dispute within 48h if mismatched.",
  "Hồ sơ kiểm định gốc & ảnh chụp trước đóng gói bảo vệ người bán trước khiếu nại sai sự thật.":
    "Original inspection logs and pre-packing photos shield sellers from false disputes.",
  "Đồng hồ 48 giờ chỉ bắt đầu chạy sau khi đơn vị vận chuyển xác nhận giao hàng thành công đến tay người mua.":
    "The 48-hour clock only starts once the carrier confirms physical delivery to the buyer.",
  "Giải ngân & khấu trừ thuế 1,5%": "Payout & 1.5% Tax Withholding",
  "Tự động chuyển Ví Người bán": "Auto-Transfer to Seller Wallet",
  "Hoàn tất giải ngân & chứng từ thuế NĐ 117/2025":
    "Completed payout & Decree 117/2025 tax voucher",
  "Nhận chứng từ giao dịch minh bạch và mở quyền đánh giá xác thực (Verified Buyer Review).":
    "Receive a verified transaction receipt and unlock Verified Buyer Review access.",
  "Nhận tự động 98,5% tiền hàng về Ví H²H kèm chứng từ khấu trừ thuế theo NĐ 117/2025/NĐ-CP.":
    "Automatically receive 98.5% net proceeds to H²H Wallet along with Decree 117/2025/ND-CP tax documentation.",
  "Hết 48 giờ không có tranh chấp (hoặc ngay khi người mua xác nhận hài lòng), tiền giải ngân tức thì và hoàn 100% cọc cho người không thắng phiên.":
    "Once 48 hours pass dispute-free (or upon buyer confirmation), funds release instantly and 100% of deposits refund to non-winning bidders.",
  "Quyền lợi người mua": "Buyer Protection",
  "Bảo vệ người bán": "Seller Protection",
  "Bảo vệ người mua": "Buyer Protection",

  // Escrow Tax Simulator
  "Tính thử phí & thuế C2C": "C2C Fee & Tax Simulator",
  "NĐ 117/2025": "Decree 117/2025",
  "Giá trị món hàng giả định": "Simulated Item Value",
  "Miễn phí (đơn > 500k)": "Free (orders > 500k)",
  "Người mua thanh toán": "Buyer Pays",
  "Khấu trừ thuế người bán (1,5%)": "Seller Tax Withholding (1.5%)",
  "Thực nhận Ví Người bán (sau 48h)": "Seller Net Payout (after 48h)",

  // 12-Step Inspection Section
  "Hồ sơ HypeVerified": "HypeVerified Dossier",
  "Quy trình kiểm định vật lý 12 bước": "12-Step Physical Inspection Process",
  "Mọi món đồ cũ trước khi vào hộp Blindbox hoặc lên sàn kiểm định đều vượt qua 4 giai đoạn bắt buộc.":
    "Every pre-loved item passes four mandatory lab stages before entering a Blindbox or verified storefront.",
  "Hộp Kraft Hype2Hand Checked and Sanitized 3D":
    "3D Hype2Hand Checked and Sanitized Kraft Box",
  "Đóng gói Kraft tái chế · Tem Checked & Sanitized":
    "Recycled Kraft Packaging · Checked & Sanitized Seal",
  "Linh vật HypeFox kiểm định kính lúp 12 bước":
    "HypeFox Mascot with 12-Step Inspection Loupe",
  "Cáo Kiểm Định H²H · Kính lúp 12 bước & QR Passport":
    "H²H Inspector Fox · 12-Step Loupe & QR Passport",
  "Giai đoạn 1 · Bước 01–03": "Phase 1 · Steps 01–03",
  "Xác thực nguồn gốc & cấu trúc": "Authenticity & Structural Check",
  "Kiểm tra nhãn mác thương hiệu, chất liệu vải/kim loại/gốm và font chữ tem gốc.":
    "Inspect brand labels, fabric/metal/ceramic composition, and original tag typography.",
  "Đối chiếu số Serial / IMEI / mã lô sản xuất với đồ công nghệ retro & đồng hồ.":
    "Cross-check serial numbers, IMEI, and batch codes on retro electronics & vintage watches.",
  "Kiểm tra cấu trúc khung, khóa kéo, đường may chịu lực và linh kiện nguyên bản.":
    "Verify structural frame integrity, zippers, stress stitching, and original hardware.",
  "Giai đoạn 2 · Bước 04–06": "Phase 2 · Steps 04–06",
  "Đo thực tế & công khai khuyết điểm": "True Measurements & Flaw Logging",
  "Đo kích thước thực bằng thước chuẩn (vai, ngực, dài áo, size chân hoặc kích thước mm).":
    "Record exact physical dimensions (shoulder, chest, length, EU shoe size, or millimeter specs).",
  "Chụp ảnh cận cảnh dưới ánh sáng trung tính mọi vết sờn, xước dăm hoặc dấu thời gian.":
    "Capture neutral-lit macro photos of every scuff, hairline scratch, or sign of wear.",
  "Ghi nhận minh bạch vào mục Công khai khuyết điểm ngay trên trang sản phẩm.":
    "Publish transparent findings in the Upfront Flaw Disclosure panel on every listing.",
  "Giai đoạn 3 · Bước 07–09": "Phase 3 · Steps 07–09",
  "Vệ sinh chuyên sâu & khử khuẩn UV": "Deep Cleaning & UV-C Sanitization",
  "Làm sạch bề mặt phù hợp từng chất liệu (hấp hơi nước, giặt khô, vệ sinh tiếp điểm mạch).":
    "Apply material-safe restoration (steam press, dry cleaning, IPA circuit contact cleaning).",
  "Khử mùi và chiếu tia UV-C tiêu chuẩn để sản phẩm sẵn sàng sử dụng ngay khi mở hộp.":
    "Deodorize and sterilize under UV-C lamps so every item arrives ready to wear or use.",
  "Chấm điểm cuối cùng theo thang Grade S / A / B hoặc nhóm Đồ Tái Chế (Upcycled).":
    "Assign final certification across Grade S / A / B or Upcycled Craft tiers.",
  "Giai đoạn 4 · Bước 10–12": "Phase 4 · Steps 10–12",
  "Niêm phong Kraft & phát hành QR": "Kraft Sealing & QR Passport Issue",
  "Đóng gói 100% hộp giấy Kraft tái chế + giấy chèn chống sốc, không dùng màng co nhựa.":
    "Pack in 100% recycled Kraft cartons with shock-safe paper fill—zero plastic wrap.",
  "Dán tem niêm phong 1 lần tích hợp QR Passport liên kết thẳng hồ sơ kiểm định.":
    "Apply a single-use tamper seal linking via QR Passport directly to the lab dossier.",
  "Lưu ảnh đối chiếu trước xuất kho để làm bằng chứng xử lý tranh chấp trong 24 giờ.":
    "Archive pre-dispatch studio photos as immutable evidence for 24-hour dispute resolution.",

  // Interactive Cond Scale Explorer
  "Chuẩn minh bạch tình trạng": "Condition Transparency Standard",
  "Tra cứu thang điểm Cond 3D": "Interactive 3D Cond Scale Explorer",
  "Chọn từng hạng điểm để xem mẫu đối chiếu 3D và tiêu chuẩn hao mòn tương ứng.":
    "Select any grade to inspect 3D studio specimens and exact wear allowances.",
  "Chọn hạng tình trạng Cond": "Select Cond condition grade",
  "Mức độ hao mòn cho phép": "Permitted Wear Criteria",
  "Phù hợp với": "Best Suited For",
  "Độc bản": "1-of-1",
  "Mẫu trưng bày 3D chuẩn Grade S · Bề mặt như mới":
    "Grade S 3D Studio Specimen · Near-Mint Surface",
  "Gần như mới · Sưu tầm trưng bày": "Near-Mint · Display Collector Grade",
  "Không vết rách, không ố, bề mặt sắc nét; có thể chỉ thiếu hộp gốc hoặc có dấu lưu trữ cực nhỏ dưới kính lúp.":
    "Zero tears, zero stains, crisp finish; may lack original box or show microscopic storage marks under magnification.",
  "Phù hợp làm quà tặng, đồ sưu tầm hiếm và các phiên đấu giá C2C giá trị cao.":
    "Ideal for gifting, rare archive collecting, and high-value C2C auctions.",
  "Hoàn 100% trong 48h nếu thực tế thấp hơn chuẩn 9.5/10 hoặc sai lệch ảnh cận cảnh.":
    "100% refund within 48h if physical condition falls below 9.5/10 or differs from macro photos.",
  "Mẫu máy ảnh 3D chuẩn Grade A · Giữ gìn rất đẹp":
    "Grade A 3D Camera Specimen · Well-Preserved",
  "Rất đẹp · Đã dùng giữ gìn": "Excellent · Gently Pre-Loved",
  "Dấu sử dụng rất nhẹ và đồng đều (phai wash tự nhiên hoặc xước hairline khó thấy ở khoảng cách 50cm).":
    "Light, even signs of use (natural wash fade or faint hairline marks invisible at 50cm).",
  "Lựa chọn cân bằng nhất giữa ngoại hình xuất sắc và mức giá tiết kiệm 40–65% so với hàng mới.":
    "Best balance of crisp appearance and 40–65% savings versus brand-new retail.",
  "Công khai đủ ảnh vết nhỏ trước khi mua · Bảo vệ Escrow 48h & hoàn lỗi ẩn 7 ngày (Blindbox).":
    "All minor marks photographed upfront · 48h Escrow shield & 7-day hidden-flaw refund (Blindbox).",
  "Mẫu máy game Retro 3D chuẩn Grade B · Đậm patina":
    "Grade B 3D Retro Handheld Specimen · Rich Patina",
  "Đậm chất Vintage · Hoạt động hoàn hảo": "Authentic Vintage Patina · 100% Functional",
  "Có patina cổ điển rõ nét theo năm tháng (mòn gờ nhẹ, sờn viền denim), kết cấu & công năng hoạt động 100%.":
    "Distinct vintage patina from honest use (light edge rub or denim fade), with 100% intact structure and function.",
  "Dành cho người chuộng thẩm mỹ retro đích thực, giá dễ tiếp cận và bền bỉ sử dụng hằng ngày.":
    "Made for lovers of genuine retro character at accessible everyday prices.",
  "Mọi điểm hao mòn đều được đánh dấu rõ trong phần Ghi nhận khuyết điểm.":
    "Every wear spot is clearly noted inside the Upfront Flaw Disclosure section.",
  "Mẫu gốm di sản 3D chuẩn Upcycled · Chế tác độc bản":
    "Upcycled 3D Heritage Ceramic Specimen · One-of-a-Kind Craft",
  "Chế tác tái sinh thủ công · Duy nhất 1 bản": "Handcrafted Reborn Piece · Strictly 1-of-1",
  "Phục chế hoặc tái tạo từ vật liệu denim, da, bạc, gốm cũ bởi nghệ nhân; mỗi món có họa tiết không trùng lặp.":
    "Artisan-restored or reworked from salvaged denim, leather, silver, or ceramics; no two pieces share the same grain.",
  "Người sưu tầm cá tính, ưu tiên thời trang tuần hoàn và giá trị thủ công độc bản.":
    "For individuality-driven collectors prioritizing circular fashion and artisan craft.",
  "Kiểm tra độ bền mối ghép & an toàn tiếp xúc trước khi gắn tem HypeVerified.":
    "Joint durability and skin-safe finish tested prior to HypeVerified sealing.",

  // Refund & Dispute Matrix
  "Minh họa 3D mở hộp Blindbox được bảo vệ hoàn tiền 7 ngày":
    "3D illustration of Blindbox unboxing protected by 7-day refund policy",
  "Quay clip mở kiện · Hoàn tiền thẳng về Ví H²H":
    "Film your unboxing · Instant refund straight to H²H Wallet",
  "Chính sách đổi trả & hoàn tiền": "Returns & Refund Policy",
  "Khung thời hạn bảo vệ & SLA xử lý tranh chấp":
    "Protection Windows & Dispute Resolution SLA",
  "48 GIỜ · C2C": "48 HOURS · C2C",
  "Sai mô tả / nghi giả": "Not as Described / Authenticity",
  "Mở khiếu nại kèm video nguyên tem QR trong 48h từ lúc nhận hàng. Tiền Escrow đóng băng ngay lập tức.":
    "Open a claim with an intact QR-seal unboxing video within 48h of delivery. Escrow funds freeze immediately.",
  "7 NGÀY · B2C": "7 DAYS · B2C",
  "Hoàn 100% lỗi ẩn": "100% Hidden-Flaw Refund",
  "Áp dụng với Blindbox nếu phát hiện vết rách, ố bẩn hoặc lỗi kỹ thuật chưa ghi nhận trước khi đóng hộp.":
    "Covers B2C Blindboxes if undisclosed tears, stains, or functional defects appear upon opening.",
  "SLA ≤ 24 GIỜ": "SLA ≤ 24 HOURS",
  "Đối chiếu ảnh kho": "Warehouse Photo Audit",
  "Vận hành đối chiếu hồ sơ kiểm định 12 bước với clip mở kiện để chốt hoàn tiền minh bạch trong 24 giờ.":
    "Operations cross-checks the 12-step pre-dispatch dossier against your unboxing clip to settle refunds within 24 hours.",

  // Security & Privacy Architecture (including split inline fragments!)
  "Bảo mật hệ thống & Quyền riêng tư": "System Security & Privacy Rights",
  "Hạ tầng kỹ thuật & tuân thủ Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15":
    "Technical Infrastructure & Personal Data Protection Law 91/2025/QH15",
  "Linh vật HypeFox Lưu Trữ Bảo Mật trong vòng lăng kính 3D":
    "HypeFox Security Archivist Mascot inside 3D holographic prism ring",
  "Kho lưu trữ mã hóa & Nhật ký kiểm toán": "Encrypted Vault & Immutable Audit Trail",
  "An toàn tài khoản & chống gian lận": "Account Security & Anti-Fraud Controls",
  "Mã hóa toàn bộ đường truyền": "End-to-end transport encryption via",
  ", băm mật khẩu": ", password hashing with",
  "kèm salt ngẫu nhiên và phiên token giới hạn thời gian.":
    "using random salts and time-limited session tokens.",
  "Khóa giao dịch ví ở mức dòng dữ liệu (": "Wallet ledger protected with database",
  "), chống ghi đúp bằng khóa idempotency và tự động chặn người bán tự đấu giá món hàng của chính mình.":
    "), idempotency keys preventing double charges, and automatic anti-shill bidding protection.",
  "Phân quyền tối thiểu theo vai trò (": "Least-privilege role-based access (",
  ") kèm nhật ký kiểm toán mọi thao tác duyệt tin và xuất nhập kho.":
    ") with full audit trails on every moderation decision and stock adjustment.",
  "Quyền kiểm soát dữ liệu cá nhân (Luật 91/2025/QH15)":
    "Personal Data Rights (Law 91/2025/QH15)",
  "Hype2Hand chỉ thu thập dữ liệu tối thiểu cho vận chuyển, thanh toán và nghĩa vụ thuế — cam kết":
    "Hype2Hand collects only minimal data needed for shipping, payments, and tax compliance — pledged",
  "không bán dữ liệu khách hàng cho bên thứ ba":
    "never to sell customer data to third parties",
  "Quyền xem & trích xuất hồ sơ": "Right to access & export data",
  "Quyền chỉnh sửa thông tin": "Right to rectify information",
  "Quyền rút đồng ý tiếp thị": "Right to withdraw marketing consent",
  "Quyền yêu cầu xóa dữ liệu": "Right to request data deletion",

  // FAQ Section (all 6 Q&As)
  "Giải đáp thực tế": "Practical Answers",
  "Câu hỏi thường gặp về an toàn & chính sách": "Frequently Asked Trust & Policy Questions",
  "Câu hỏi thường gặp": "Frequently Asked Questions",
  "Tìm câu hỏi chính sách": "Search policy questions",
  "Tìm: hoàn cọc, thuế, video…": "Search: refund, tax, video…",
  "Khi nhận hàng cần quay video mở kiện như thế nào để được bảo vệ Escrow 48h?":
    "How should I record an unboxing video to stay covered by 48h Escrow?",
  "Bạn chỉ cần quay liền mạch 1 clip ngắn từ lúc hộp Kraft còn nguyên tem niêm phong QR đến khi mở ra kiểm tra bề mặt món đồ. Nếu phát hiện sai mô tả, sai số đo hoặc hư hại vận chuyển, gửi clip trong mục Tài khoản trong vòng 48 giờ để được xử lý trong 24 giờ.":
    "Simply film one continuous short clip starting from the intact QR-sealed Kraft box through opening and inspecting the item. If you find any mismatch, wrong measurement, or transit damage, submit the clip under Account within 48 hours for 24-hour resolution.",
  "Nếu tham gia phòng đấu giá nhưng không thắng lô nào thì bao lâu nhận lại tiền cọc?":
    "If I join an auction room and don't win any lot, how soon is my deposit refunded?",
  "Ngay khi phòng đấu giá kết thúc, nếu bạn không thắng bất kỳ lô nào, 100% tiền cọc vào phòng sẽ được mở nút hoàn tự động về Ví H²H (hoặc dùng lại ngay cho phiên khác). Nếu dùng Free Session Pass từ Blindbox, bạn không cần cọc đồng nào.":
    "As soon as the auction room closes without a winning bid, 100% of your room entry deposit becomes immediately refundable to your H²H Wallet (or reusable for another room). If you entered with a Blindbox Free Session Pass, zero deposit is required.",
  "Thuế 1,5% theo Nghị định 117/2025/NĐ-CP tính cho người mua hay người bán?":
    "Does the 1.5% tax under Decree 117/2025/ND-CP apply to the buyer or the seller?",
  "Khoản khấu trừ 1,5% áp dụng trên doanh thu thực nhận của người bán cá nhân trong giao dịch C2C khi tiền Escrow được giải ngân. Người mua chỉ trả đúng giá niêm yết (hoặc giá thắng đấu giá) cộng phí vận chuyển nếu đơn từ 500.000₫ trở xuống.":
    "The 1.5% withholding applies solely to individual sellers' C2C proceeds upon Escrow payout. Buyers only pay the listed (or winning bid) price plus standard shipping on orders of 500,000₫ or less.",
  "Đơn mua Blindbox B2C mở ra chưa hợp gu thì có bán lại được không?":
    "If my B2C Blindbox item isn't my style, can I resell it on the platform?",
  "Có. Với món đồ đạt chuẩn và còn tem QR HypeVerified, bạn có thể đăng bán lại trực tiếp trên Sàn đồ cũ C2C ngay trong trang Tài khoản chỉ bằng một chạm, không cần chụp kiểm định lại từ đầu.":
    "Yes. As long as the item keeps its HypeVerified QR tag intact, you can relist it directly onto the C2C Marketplace in one tap from your Account page without repeating the full inspection.",
  "Hype2Hand bảo vệ dữ liệu cá nhân theo Luật 91/2025/QH15 ra sao?":
    "How does Hype2Hand protect personal data under Law 91/2025/QH15?",
  "Chúng tôi chỉ thu thập thông tin tối thiểu cho vận chuyển, thanh toán và nghĩa vụ thuế; mã hóa toàn bộ truyền tải bằng HTTPS/TLS và băm mật khẩu bằng PBKDF2-SHA256 kèm salt ngẫu nhiên. Bạn có toàn quyền xem, chỉnh sửa, rút đồng ý tiếp thị hoặc yêu cầu xóa dữ liệu bất kỳ lúc nào.":
    "We collect only the minimum data needed for fulfillment, payments, and tax compliance; all traffic is encrypted with HTTPS/TLS and passwords are hashed using PBKDF2-SHA256 with random salts. You may access, edit, opt out, or delete your data anytime.",
  "Tại sao chỉ người đã mua mới được viết đánh giá trên Sàn đồ cũ?":
    "Why can only verified buyers leave reviews on the Marketplace?",
  "Để loại bỏ đánh giá ảo và seeding, hệ thống khóa quyền đánh giá sao gắn liền với đơn hàng đã hoàn tất thực tế của tài khoản đó (Verified Buyer Review).":
    "To eliminate fake reviews and astroturfing, rating privileges are strictly tied to completed orders from that account (Verified Buyer Review).",

  // =========================================================================
  // 8. Account, Auth, Checkout, Admin, API Errors & Wallet Ledger
  // =========================================================================
  "Tài khoản Hype2Hand": "Hype2Hand Account",
  "Tạo tài khoản mới": "Create New Account",
  "Đóng hộp thoại đăng nhập": "Close sign-in dialog",
  "Tên hiển thị": "Display Name",
  "Nguyễn Văn A": "Alex Nguyen",
  "Nguyễn Minh Anh": "Minh Anh Nguyen",
  "Mật khẩu": "Password",
  "Tối thiểu 8 ký tự": "Minimum 8 characters",
  "Ẩn mật khẩu": "Hide password",
  "Hiện mật khẩu": "Show password",
  "Cho phép dán mật khẩu từ trình quản lý mật khẩu.":
    "Password manager paste is fully supported.",
  "Đang xác thực…": "Authenticating…",
  "Tạo tài khoản": "Create Account",
  "Chưa có tài khoản? Tạo tài khoản mới": "New here? Create an account",
  "Đã có tài khoản? Quay lại đăng nhập": "Already have an account? Sign in",
  "Tên hiển thị cần ít nhất 2 ký tự.": "Display name must be at least 2 characters.",
  "Nhập địa chỉ email hợp lệ có ký tự @.": "Enter a valid email address containing @.",
  "Mật khẩu cần tối thiểu 8 ký tự.": "Password must be at least 8 characters.",
  "Không thể xác thực tài khoản.": "Unable to authenticate account.",

  // Account Page
  "Đang kiểm tra phiên đăng nhập…": "Checking sign-in session…",
  "Ví H²H & Lịch sử đơn hàng": "H²H Wallet & Order History",
  "Đăng nhập để quản lý số dư ví, vé đấu giá miễn phí, lịch sử mua sắm và hồ sơ đăng bán C2C.":
    "Sign in to manage your wallet balance, free auction passes, order history, and C2C seller profile.",
  "Tài khoản thành viên": "Member Account",
  "Thành viên Hype2Hand": "Hype2Hand Member",
  "Ví Hype2Hand": "Hype2Hand Wallet",
  "Nạp demo 200.000₫": "Top-up 200,000₫ Demo",
  "Rút 100.000₫ (0₫ phí)": "Withdraw 100,000₫ (0₫ fee)",
  "Kênh người bán C2C": "C2C Seller Studio",
  "Đăng ký bán lại món đồ cũ": "Register to Resell Secondhand",
  "Đưa sản phẩm Blindbox chưa hợp gu hoặc đồ sưu tầm của bạn lên sàn kiểm định Hype2Hand với phí sàn 12% GMV (bao gồm kiểm định & Escrow 48h).":
    "List unwanted Blindbox finds or rare collectibles on the verified Hype2Hand floor at 12% GMV fee (includes 12-step inspection & 48h Escrow).",
  "Hồ sơ người bán đã gửi": "Seller Application Submitted",
  "Gửi hồ sơ đăng bán C2C": "Submit C2C Seller Application",
  "Đã gửi hồ sơ đăng bán C2C. Kiểm duyệt viên sẽ xác nhận trong 24 giờ.":
    "C2C seller profile submitted. A moderator will review within 24 hours.",
  "Hồ sơ người bán của bạn đã tồn tại trên hệ thống.":
    "Your seller profile already exists in the system.",
  "Không thể gửi hồ sơ người bán.": "Unable to submit seller profile.",
  "Không thể tải dữ liệu tài khoản.": "Unable to load account data.",
  "Không thể rút tiền.": "Unable to process withdrawal.",
  "Không thể thanh toán đơn đấu giá.": "Unable to pay auction order.",
  "Đang tải đơn hàng…": "Loading orders…",
  "Bạn chưa có đơn hàng nào.": "You have no orders yet.",
  "Đang tải lịch sử giao dịch…": "Loading transaction ledger…",
  "Chưa có giao dịch ví nào.": "No wallet transactions yet.",
  "Nạp tiền vào Ví H²H": "H²H Wallet Top-Up",
  "Rút tiền từ Ví H²H": "H²H Wallet Withdrawal",
  "Số dư Ví H²H không đủ": "Insufficient H²H Wallet balance",
  "Phòng đấu giá chưa kết thúc": "Auction room has not ended yet",
  "Cần hoàn tất cọc sản phẩm lô thắng trước khi hoàn cọc phiên":
    "Winning lot deposit must be completed before refunding session deposit",

  // Order & Payment Status Badges
  "Chờ thanh toán": "Pending Payment",
  "Đã thanh toán": "Paid",
  "Đã xác nhận": "Confirmed",
  "Đang xử lý": "Processing",
  "Sẵn sàng giao": "Ready to Ship",
  "Đang giao": "In Transit",
  "Đã giao": "Delivered",
  "Hoàn tất": "Completed",
  "Đã hủy": "Cancelled",
  "Hết hạn": "Expired",
  "COD khi nhận": "Cash on Delivery",
  "Đã cọc 10%": "10% Deposited",
  "Chưa trả": "Unpaid",
  "Đã trả": "Paid",
  "Đang chờ": "Pending",
  "Đã hoàn": "Refunded",
  "Mới": "New",
  "Như mới": "Like New",
  "Đã dùng – tốt": "Pre-Owned – Good",
  "Đã dùng – khá": "Pre-Owned – Fair",
  "Đã dùng – kém": "Pre-Owned – Worn",

  // Checkout Page
  "Thanh toán an toàn": "Secure Checkout",
  "Thanh toán & Bảo vệ Escrow 48h": "Checkout & 48h Escrow Protection",
  "Hoàn tất đơn hàng của bạn": "Complete Your Order",
  "Phí vận chuyển chuẩn 30.000₫ và tự động miễn phí cho đơn trên 500.000₫, khớp 100% với hóa đơn hệ thống.":
    "Standard shipping is 30,000₫ and automatically free on orders over 500,000₫, matching backend invoices 100%.",
  "Chưa có sản phẩm nào trong giỏ hàng": "Your cart is currently empty",
  "Thêm một hộp Blindbox hoặc món đồ cũ để tiến hành thanh toán.":
    "Add a Blindbox or pre-loved item to proceed to checkout.",
  "Chọn Blindbox": "Browse Blindboxes",
  "Vui lòng kiểm tra lại thông tin giao hàng:": "Please review your shipping details:",
  "Nhập họ và tên người nhận (tối thiểu 2 ký tự).":
    "Enter recipient full name (at least 2 characters).",
  "Nhập số điện thoại hợp lệ từ 8 đến 15 chữ số.":
    "Enter a valid phone number between 8 and 15 digits.",
  "Nhập số điện thoại hợp lệ từ 9 đến 15 chữ số.":
    "Enter a valid phone number between 9 and 15 digits.",
  "Phí vận chuyển (2 đơn tách riêng)": "Shipping Fee (2 separate orders)",
  "Nhập địa chỉ nhận hàng rõ ràng (đường, phường/quận, thành phố).":
    "Enter a complete shipping address (street, district, city).",
  "Vui lòng đăng nhập để hoàn tất đơn hàng.": "Please sign in to complete your order.",
  "Không thể xử lý đơn hàng. Vui lòng thử lại.": "Unable to process order. Please try again.",
  "1. Thông tin giao hàng": "1. Shipping Information",
  "Họ và tên": "Full Name",
  "Số điện thoại": "Phone Number",
  "Địa chỉ nhận hàng": "Shipping Address",
  "Số nhà, đường, quận/huyện, tỉnh/thành phố": "Street address, ward/district, city/province",
  "2. Phương thức thanh toán": "2. Payment Method",
  "Ví Hype2Hand (Trừ trực tiếp · Đang hoạt động)": "Hype2Hand Wallet (Instant Debit · Live)",
  "Đăng nhập để kiểm tra số dư ví của bạn.": "Sign in to check your wallet balance.",
  "Thanh toán khi nhận hàng — COD (Đang hoạt động)": "Cash on Delivery — COD (Live)",
  "Thanh toán khi nhận hàng": "Cash on Delivery",
  "Kiểm tra tem niêm phong và thanh toán cho đơn vị giao hàng.":
    "Verify the intact tamper seal and pay the courier upon arrival.",
  "VietQR / Chuyển khoản ngân hàng (Mô phỏng xác nhận demo)":
    "VietQR / Bank Transfer (Simulated Demo Confirmation)",
  "Môi trường thử nghiệm xác nhận tự động; MoMo, ZaloPay, thẻ và BNPL kết nối cổng thương mại khi ra mắt chính thức.":
    "Demo sandbox auto-confirms instantly; MoMo, ZaloPay, cards, and BNPL connect live at public launch.",
  "Tóm tắt đơn hàng": "Order Summary",
  "Miễn phí (> 500k)": "Free (> 500k)",
  "Bảo vệ Escrow 48 giờ sau khi nhận hàng và hoàn tiền 100% trong 7 ngày với lỗi ẩn của Blindbox.":
    "48-hour Escrow protection upon delivery plus 100% 7-day refund for hidden Blindbox flaws.",
  "Đang tạo đơn hàng…": "Creating order…",
  "Xác nhận đặt hàng": "Confirm & Place Order",
  "Đặt hàng ngay": "Place Order Now",
  "Đơn hàng đã được ghi nhận": "Order Confirmed",
  "Cảm ơn bạn đã mua sắm tại Hype2Hand. Mọi đơn Blindbox đã tự động kích hoạt Free Session Pass trong Ví H²H của bạn.":
    "Thank you for shopping at Hype2Hand. Any Blindbox order has automatically credited a Free Session Pass to your H²H Wallet.",
  "Đơn Blindbox B2C": "B2C Blindbox Order",
  "Đơn Sàn đồ cũ": "Marketplace Order",
  "Xem lịch sử đơn hàng": "View Order History",

  // Admin Console
  "Đang kiểm tra đăng nhập…": "Verifying admin session…",
  "Hype2Hand · Cổng quản trị": "Hype2Hand · Operations Portal",
  "Đăng nhập quản trị viên": "Staff Sign In",
  "Đăng nhập bằng tài khoản ADMIN, SHOP_OPERATOR hoặc MODERATOR để vận hành đơn hàng, kho và duyệt tin đăng.":
    "Sign in with an ADMIN, SHOP_OPERATOR, or MODERATOR account to manage orders, inventory, and moderation.",
  "Quay về cửa hàng": "Back to Storefront",
  "Không đủ quyền truy cập": "Insufficient Permissions",
  "Về cửa hàng": "Storefront",
  "Hype2Hand · Điều hành nội bộ": "Hype2Hand · Internal Operations",
  "Bảng điều khiển vận hành": "Operations Control Console",
  "Đang tải…": "Loading…",
  "Làm mới": "Refresh",
  "Đơn hàng Blindbox": "Blindbox Orders",
  "Tin đăng chờ duyệt": "Pending Listings",
  "SKU đang quản lý": "Managed SKUs",
  "Phân khu quản trị": "Admin console sections",
  "Đơn hàng": "Orders",
  "Duyệt tin đăng": "Moderation",
  "Tồn kho": "Inventory",
  "Đơn hàng sẵn sàng": "Ready Order",
  "Chọn đơn sẵn sàng giao (Đã trả / COD)": "Select order ready to ship (Paid / COD)",
  "Đơn vị vận chuyển": "Carrier",
  "Mã vận đơn": "Tracking Code",
  "Tạo vận đơn": "Create Shipment",
  "Mã đơn": "Order #",
  "Trạng thái": "Status",
  "Thanh toán": "Payment",
  "Tổng tiền": "Total",
  "Chưa có đơn hàng nào.": "No orders yet.",
  "Ghi chú kiểm duyệt (tùy chọn — lưu vào AuditEvent)":
    "Moderation note (optional — logged to AuditEvent)",
  "Ví dụ: Đã kiểm tra ảnh đường may và nhãn size":
    "e.g., Verified stitching macro photos and size tag",
  "Hiện không có tin đăng nào đang chờ kiểm duyệt.":
    "No listings are currently awaiting moderation.",
  "Duyệt đăng": "Approve",
  "Yêu cầu sửa": "Request Changes",
  "Từ chối": "Reject",
  "Chọn mã SKU": "Select SKU code",
  "Chênh lệch (+/-)": "Delta (+/-)",
  "+5 hoặc -2": "+5 or -2",
  "Lý do kiểm toán": "Audit Reason",
  "Kiểm kê kho định kỳ": "Routine inventory audit",
  "Điều chỉnh tồn kho": "Inventory adjustment",
  "Cập nhật kho": "Update Stock",
  "Mã SKU": "SKU Code",
  "Trên kho": "On Hand",
  "Đang giữ": "Reserved",
  "Khả dụng": "Available",
  "Không tải được dữ liệu quản trị.": "Unable to load admin data.",
  "Không tạo được vận đơn.": "Unable to create shipment.",
  "Không cập nhật được tồn kho.": "Unable to adjust stock.",
  "Đã cập nhật quyết định kiểm duyệt kèm nhật ký kiểm toán.":
    "Moderation decision saved with audit log entry.",
  "Không duyệt được tin đăng.": "Unable to review listing.",
  "Đạt chuẩn kiểm định và hình ảnh": "Meets inspection and photo standards",
  "Cần bổ sung ảnh cận cảnh khuyết điểm": "Additional macro flaw photos required",
  "Không đáp ứng chính sách đăng bán": "Does not meet listing guidelines",

  // Redesigned 3-Role Operations Console (`/admin` — Shell, Login, Roles & Workspaces)
  "Đang xác thực phiên vận hành Hype2Hand…": "Verifying Hype2Hand operations session…",
  "Không tải được dữ liệu bảng điều khiển vận hành.":
    "Unable to load operations console data.",
  "Không tải được danh sách đơn Sàn đồ cũ.":
    "Unable to load Marketplace orders.",
  "Không tải được hàng đợi kiểm duyệt C2C.":
    "Unable to load C2C moderation queue.",
  "Không tải được danh bạ tài khoản RBAC.":
    "Unable to load RBAC account directory.",
  "Không tải được nhật ký kiểm toán.": "Unable to load audit log.",
  "Không thể tạo vận đơn.": "Unable to create shipment.",
  "Không thể chạy tác vụ giải phóng giữ chỗ.":
    "Unable to run expired reservation release.",
  "Không thể cập nhật tồn kho SKU.": "Unable to update SKU inventory.",
  "Đã duyệt mở bán tin đăng và ghi nhận AuditEvent.":
    "Listing approved for sale and logged to AuditEvent.",
  "Đã gửi yêu cầu bổ sung thông tin đến người bán.":
    "Change request sent to the seller.",
  "Đã từ chối tin đăng và ghi nhận lý do kiểm toán.":
    "Listing rejected and audit reason recorded.",
  "Không thể cập nhật quyết định kiểm duyệt.":
    "Unable to save moderation decision.",
  "Đóng thông báo lỗi": "Dismiss error notice",
  "Đóng thông báo": "Dismiss notice",

  "Tổng quan điều hành": "Executive Overview",
  "Tổng quan Vận hành Kho": "Warehouse Operations Overview",
  "Tổng quan Kiểm duyệt": "Moderation Overview",
  "Chỉ số doanh thu 3 kênh, kiểm định chất lượng và sức khỏe hệ thống":
    "3-channel revenue metrics, quality grading, and platform health",
  "Điều phối giao vận SLA 24h, tồn kho Blindbox và năng lực xuất kho":
    "24h SLA fulfillment dispatch, Blindbox inventory, and warehouse readiness",
  "Chất lượng sản phẩm toàn sàn, tiến độ kiểm duyệt C2C và cộng đồng":
    "Platform condition quality, C2C review velocity, and community engagement",
  "Đơn hàng & Giao vận": "Orders & Fulfillment",
  "Đơn hàng & Tạo vận đơn": "Orders & Shipment Dispatch",
  "Xử lý đơn Blindbox B2C, đơn Sàn đồ cũ C2C và tạo vận đơn đối tác":
    "Process B2C Blindbox & C2C Marketplace orders and dispatch carrier shipments",
  "Kiểm duyệt C2C": "C2C Moderation",
  "Hàng đợi Kiểm duyệt C2C": "C2C Moderation Queue",
  "Thẩm định tin đăng theo quy trình 12 bước và lưu nhật ký kiểm toán":
    "Verify listings under the 12-step standard with immutable audit logging",
  "Kho & SKU Blindbox": "Warehouse & Blindbox SKUs",
  "Quản trị Tồn kho SKU": "SKU Inventory Control",
  "Cập nhật tồn kho Blindbox tức thì và phân bổ danh mục đồ cũ":
    "Adjust Blindbox SKU stock in real time and track secondhand catalog mix",
  "Lịch phiên Đấu giá": "Auction Schedule",
  "Đấu giá & Tạp chí": "Auctions & Journal",
  "Giám sát Đấu giá": "Auction Operations",
  "Chế độ chỉ xem · Theo dõi 5 phòng đấu giá để chuẩn bị đóng gói sau phiên":
    "Read-only view · Track all 5 auction rooms to coordinate post-auction packing",
  "Giám sát tuân thủ 5 phòng đấu giá và chỉ số tương tác Tạp chí H²H":
    "Compliance monitoring across 5 auction rooms and H²H Journal engagement",
  "Theo dõi trực tiếp 5 phòng đấu giá, 20 lô hàng và cọc tham gia":
    "Live monitoring of 5 auction rooms, 20 lots, and participant deposits",
  "Nhân sự & Kiểm toán": "RBAC & Audit Trail",
  "Danh bạ phân quyền RBAC và nhật ký kiểm toán bất biến hệ thống":
    "RBAC staff directory and immutable system audit trail",

  "Quản trị Điều hành": "Executive Control",
  "Toàn quyền 6 phân khu điều hành": "Full access across all 6 ops workspaces",
  "Toàn quyền 6 phân khu & Kiểm toán": "Full access to all 6 workspaces & Audit",
  "Vận hành Kho & Giao vận": "Warehouse & Fulfillment",
  "Vận hành Kho": "Warehouse Ops",
  "Đơn hàng · Vận đơn · Kho SKU": "Orders · Shipments · SKU Stock",
  "Đơn hàng, Vận đơn & Tồn kho SKU": "Orders, Shipments & SKU Inventory",
  "Kiểm duyệt & Chất lượng": "Trust & Moderation",
  "Kiểm duyệt viên": "Moderator",
  "Duyệt tin C2C · Đấu giá · Tạp chí": "C2C Review · Auctions · Journal",
  "Duyệt tin C2C, Đấu giá & Tạp chí": "C2C Review, Auctions & Journal",
  "Hoạt động ổn định": "Systems Operational",
  "Phân khu vận hành nội bộ": "Internal operations workspaces",
  "Phân khu được cấp quyền": "Authorized Workspaces",
  "Chỉ xem": "Read-Only",
  "Trung tâm Chính sách": "Policy Center",
  "Thanh điều hướng quản trị": "Admin navigation sidebar",
  "Menu điều hướng quản trị": "Admin navigation drawer",
  "Đóng thanh điều hướng": "Close navigation drawer",
  "Mở menu điều hướng quản trị": "Open admin navigation menu",
  "Đồng bộ": "Synced",
  "Làm mới dữ liệu": "Refresh data",
  "Chọn ngôn ngữ Tiếng Việt hoặc Tiếng Anh":
    "Switch language between Vietnamese and English",
  "Chuyển sang giao diện Sáng": "Switch to Light Mode",
  "Chuyển sang giao diện Đêm sao Tối": "Switch to Starry Night Dark Mode",
  "Chế độ Sáng (Hoàng hôn Hologram)": "Light Mode (Sunset Hologram)",
  "Chế độ Tối (Đêm sao Tím Xanh)": "Dark Mode (Starry Violet-Blue)",

  // Executive Staff Sign-In & Access Denied Gates
  "Vui lòng nhập địa chỉ email nhân sự hợp lệ.":
    "Please enter a valid staff email address.",
  "Mật khẩu nhân sự cần tối thiểu 8 ký tự.":
    "Staff password must be at least 8 characters.",
  "Không thể đăng nhập vào cổng vận hành.":
    "Unable to sign in to the operations portal.",
  "Cổng Điều hành Vận hành Hype2Hand": "Hype2Hand Operations Command Center",
  "Đăng nhập bằng tài khoản phân quyền RBAC để quản trị đơn hàng 3 kênh, tồn kho Blindbox, kiểm duyệt tin đăng 12 bước và nhật ký kiểm toán.":
    "Sign in with an RBAC-authorized account to manage 3-channel orders, Blindbox stock, 12-step listing moderation, and audit logs.",
  "Email nhân sự": "Staff Email",
  "Nhập mật khẩu truy cập": "Enter access password",
  "Đang xác thực quyền…": "Verifying access…",
  "Đăng nhập cổng vận hành": "Sign In to Operations Portal",
  "Truy cập nhanh 3 vai trò RBAC": "3 RBAC Staff Roles",
  "Điền nhanh tài khoản đánh giá": "One-Click Demo Role Fill",
  "Chọn một vai trò bên dưới để tự động điền thông tin đăng nhập và trải nghiệm giao diện vận hành phân tách quyền hạn thực tế.":
    "Pick a role below to auto-fill credentials and explore each tailored, permission-scoped operations dashboard.",
  "Giới hạn truy cập RBAC": "RBAC Access Restricted",
  "Không đủ quyền vận hành nội bộ": "Insufficient Internal Operations Access",
  "Đăng xuất để đổi tài khoản": "Sign Out & Switch Account",

  // Admin Labels (Statuses, Payment, Moderation, Auction, Roles, Carriers, Quick Reasons)
  "Chưa thanh toán": "Unpaid",
  "Đã hoàn tiền": "Refunded",
  "Thất bại": "Failed",
  "COD tiền mặt": "Cash on Delivery",
  "Chuyển khoản": "Bank Transfer",
  "Ví H²H": "H²H Wallet",
  "Chờ kiểm duyệt": "Pending Review",
  "Đã duyệt mở bán": "Approved & Live",
  "Yêu cầu bổ sung": "Changes Requested",
  "Đã từ chối": "Rejected",
  "Chờ duyệt": "Pending",
  "Đã duyệt": "Approved",
  "Đã lên lịch": "Scheduled",
  "Đang mở phòng": "Room Open",
  "Đang đấu giá": "Live Auction",
  "Đang trả giá": "Live Bidding",
  "Chờ lên sàn": "Queued",
  "Chờ cọc lô hàng": "Awaiting Lot Deposit",
  "Đã chốt phiên": "Sold",
  "Đã hoàn tất": "Completed",
  "Đã kết thúc": "Ended",
  "Có người thắng": "Winner Confirmed",
  "Không có lượt giá": "No Bids",
  "Đã tất toán": "Settled",
  "Chờ đặt cọc": "Awaiting Deposit",
  "Người bán C2C": "C2C Seller",
  "Người mua": "Buyer",
  "Thành viên": "Member",
  "Nhân sự nội bộ": "Internal Staff",
  "Kiểm duyệt tin C2C": "C2C Listing Review",
  "Điều chỉnh tồn kho SKU": "SKU Stock Adjustment",
  "Tạo vận đơn Blindbox": "Blindbox Shipment Created",
  "Giải phóng giữ chỗ quá hạn": "Release Expired Reservations",
  "Kiểm toán chính sách RBAC": "RBAC Policy Audit",
  "Cập nhật phân quyền": "Role Permissions Updated",
  "Tất toán phiên đấu giá": "Auction Session Settled",
  "Giao Hàng Nhanh (GHN)": "Giao Hang Nhanh (GHN)",
  "24h nội thành": "24h metro",
  "Giao Hàng Tiết Kiệm (GHTK)": "Giao Hang Tiet Kiem (GHTK)",
  "Liên tỉnh": "Inter-provincial",
  "Toàn quốc": "Nationwide",
  "Nhanh 24–48h": "Express 24–48h",
  "Đạt chuẩn 12 bước": "Meets 12-Step Standard",
  "Đạt chuẩn kiểm định 12 bước, ảnh chi tiết rõ nét và khai báo tình trạng đầy đủ.":
    "Passes 12-step verification with clear macro photos and complete condition disclosure.",
  "Thiếu ảnh cận cảnh tem/nhãn": "Missing Tag/Label Macro Photos",
  "Vui lòng bổ sung ảnh cận cảnh tem thương hiệu, đường may và nhãn size thực tế.":
    "Please add close-up photos of the brand tag, stitching, and actual size label.",
  "Chưa rõ khuyết điểm": "Unclear Flaw Disclosure",
  "Cần khai báo chi tiết hơn các vết xước/khuyết điểm nhỏ để minh bạch cho người mua.":
    "Please disclose minor scuffs or flaws in greater detail for buyer transparency.",
  "Không đúng phân hạng Cond": "Incorrect Cond Grade",
  "Ảnh thực tế chưa khớp với phân hạng tình trạng đã chọn, cần điều chỉnh lại Cond.":
    "Actual photos do not match the selected condition grade; please adjust the Cond score.",
  "Không đạt chính sách H²H": "Does Not Meet H²H Policy",
  "Sản phẩm không đáp ứng tiêu chuẩn chất lượng hoặc danh mục kiểm định của Hype2Hand.":
    "Item does not meet Hype2Hand quality standards or eligible inspection categories.",

  // Admin Charts & Gauges
  "Sàn đồ cũ C2C": "C2C Marketplace",
  "Sàn 2Hand C2C": "2Hand C2C Marketplace",
  "Cơ cấu GMV & Đơn hàng theo 3 kênh": "3-Channel GMV & Order Share",
  "So sánh tỷ trọng doanh thu giữa Blindbox B2C, Sàn đồ cũ C2C và Đấu giá C2C":
    "Revenue mix across B2C Blindbox, C2C Marketplace, and C2C Auctions",
  "Biểu đồ tròn phân bổ GMV theo kênh": "Donut chart of GMV distribution by channel",
  "Tổng GMV": "Total GMV",
  "Phân bổ Danh mục Sàn đồ cũ (10 nhóm hàng)":
    "Marketplace Category Distribution (10 Categories)",
  "Số lượng sản phẩm đang mở bán và đơn giá trung bình theo từng danh mục":
    "Active listings and average asking price by category",
  "Chưa có dữ liệu phân bổ danh mục.": "No category distribution data available.",
  "Hạng S": "Grade S",
  "Hạng A": "Grade A",
  "Hạng B": "Grade B",
  "Cond 9.5/10 · Như mới": "Cond 9.5/10 · Near-Mint",
  "Cond 9/10 · Rất tốt": "Cond 9/10 · Excellent",
  "Cond 8–8.5/10 · Chuẩn đẹp": "Cond 8–8.5/10 · Very Good",
  "Upcycled · Chế tác lại": "Upcycled · Artisan Rework",
  "Phân hạng Chất lượng Kiểm định (Cond)": "Inspection Condition Grade Mix (Cond)",
  "Tỷ trọng sản phẩm đạt chuẩn Hạng S, Hạng A, Hạng B và Tái chế sáng tạo":
    "Share of items graded Grade S, Grade A, Grade B, and Upcycled",
  "Thanh tỷ trọng phân hạng chất lượng sản phẩm":
    "Stacked quality grade distribution bar",
  "Mức tồn kho SKU Blindbox theo ngưỡng cảnh báo":
    "Blindbox SKU Stock Levels & Alert Threshold",
  "Đánh dấu ngưỡng bổ sung hàng (≤ 5 hộp) để đảm bảo SLA giao vận 24 giờ":
    "Tracks reorder threshold (≤ 5 boxes) to protect 24-hour dispatch SLA",
  "Kho ổn định": "Stock Healthy",
  "Khẩn cấp": "Critical",
  "Sắp hết": "Low Stock",
  "Ổn định": "Healthy",
  "Chưa có dữ liệu SKU Blindbox.": "No Blindbox SKU data available.",
  "Trạng thái xử lý đơn hàng toàn hệ thống": "Platform-Wide Order Status Breakdown",

  // Overview Panels (ADMIN, SHOP_OPERATOR, MODERATOR)
  "Chưa có dữ liệu tổng quan. Nhấn Làm mới để đồng bộ lại từ máy chủ.":
    "No overview data loaded yet. Click Refresh to sync from the server.",
  "Toàn cảnh Điều hành Đa kênh Hype2Hand":
    "Hype2Hand Multi-Channel Executive Overview",
  "Theo dõi đồng bộ GMV 3 kênh, năng lực kho Blindbox, hàng đợi kiểm duyệt 12 bước và nhật ký kiểm toán RBAC theo thời gian thực.":
    "Real-time visibility across 3-channel GMV, Blindbox stock capacity, 12-step moderation queue, and RBAC audit trails.",
  "Chỉ số điều hành cốt lõi": "Core executive metrics",
  "Tổng GMV 3 kênh": "Combined 3-Channel GMV",
  "Tổng đơn hàng toàn sàn": "Total Platform Orders",
  "Tồn kho Blindbox khả dụng": "Available Blindbox Stock",
  "Đủ định mức": "Above Threshold",
  "Phòng Đấu giá & Lô hàng": "Auction Rooms & Lots",
  "Tài khoản RBAC & Kiểm toán": "RBAC Accounts & Audit",
  "Tương tác Tạp chí H²H & Cộng đồng": "H²H Journal & Community Pulse",
  "Bài viết": "Articles",
  "Lượt xem": "Views",
  "Lượt thích": "Likes",
  "Phạm vi: Đơn hàng · Tạo vận đơn · Tồn kho SKU · Lịch phiên":
    "Scope: Orders · Shipment Dispatch · SKU Inventory · Auction Schedule",
  "Trung tâm Vận hành Kho & Điều phối Giao vận":
    "Warehouse & Fulfillment Operations Hub",
  "Ưu tiên xuất kho các đơn Blindbox đã xác nhận trong khung SLA 24 giờ, bổ sung kịp thời các SKU dưới ngưỡng cảnh báo và theo dõi lịch phiên đấu giá để đóng gói.":
    "Prioritize confirmed Blindbox dispatches within the 24-hour SLA, replenish low-stock SKUs, and track auction schedules for packing prep.",
  "Bổ sung tồn kho SKU": "Restock SKU Inventory",
  "Chỉ số vận hành kho và giao vận": "Warehouse and fulfillment metrics",
  "Đơn sẵn sàng giao": "Ready to Dispatch",
  "Ưu tiên xuất kho": "Dispatch Priority",
  "Đã thanh toán / COD": "Paid / Confirmed COD",
  "Tổng đơn 2 kênh": "Total B2C + C2C Orders",
  "Tổng tồn kho Blindbox": "Total Blindbox Units",
  "Cảnh báo SKU sắp hết": "Low-Stock SKU Alerts",
  "Cần nhập thêm": "Restock Needed",
  "An toàn": "Safe Level",
  "Ngưỡng cảnh báo ≤ 5 hộp": "Alert threshold ≤ 5 boxes",
  "Tiến độ xử lý SLA 24h": "24h SLA Fulfillment Rate",
  "Đơn đã xác nhận / xuất vận": "Confirmed / dispatched orders",
  "Tỷ trọng Đơn hàng & GMV theo kênh giao vận":
    "Order Volume & GMV by Fulfillment Channel",
  "Theo dõi khối lượng xử lý giữa Blindbox B2C, Sàn đồ cũ C2C và Đấu giá":
    "Workload mix across B2C Blindbox, C2C Marketplace, and Auctions",
  "Phân bổ tồn hàng 10 danh mục Sàn đồ cũ":
    "10-Category Marketplace Stock Breakdown",
  "Hỗ trợ lên kế hoạch đóng gói và chuẩn bị vật tư giao nhận":
    "Supports packing forecasts and shipping supply planning",
  "Phạm vi: Kiểm duyệt C2C 12 bước · Giám sát Đấu giá · Tạp chí H²H":
    "Scope: 12-Step C2C Moderation · Auction Compliance · H²H Journal",
  "Trung tâm Kiểm duyệt Tin đăng & Chuẩn Chất lượng Sàn":
    "Trust, Inspection & Content Moderation Hub",
  "Bảo vệ niềm tin người mua thông qua quy trình kiểm định 12 bước, minh bạch khai báo khuyết điểm và kiểm soát tuân thủ tại 5 phòng đấu giá C2C.":
    "Protect buyer trust with 12-step verification, upfront flaw disclosure, and compliance oversight across 5 C2C auction rooms.",
  "Xem Đấu giá & Tạp chí": "View Auctions & Journal",
  "Chỉ số kiểm duyệt và chất lượng": "Moderation and quality metrics",
  "Tin C2C chờ duyệt": "Pending C2C Listings",
  "Cần thẩm định": "Review Required",
  "Ghi nhận kèm AuditEvent": "Logged with AuditEvent",
  "Đạt chuẩn kiểm định 12 bước": "Meets 12-step inspection standard",
  "Từ chối & Yêu cầu sửa": "Rejected & Changes Requested",
  "Điểm Cond trung bình sàn": "Platform Avg Cond Score",
  "Chuẩn kiểm định": "Inspection Standard",
  "Tính trên toàn bộ sản phẩm mở bán": "Across all active catalog listings",
  "Đánh giá người mua": "Verified Buyer Rating",
  "Phản hồi thực tế sau giao nhận": "Post-delivery verified reviews",
  "Tương tác Tạp chí H²H": "H²H Journal Engagement",
  "Theo dõi mức độ quan tâm và bình luận cộng đồng trên các bài hướng dẫn kiểm định":
    "Track reader views and community discussions across inspection guides",
  "Xem chi tiết phiên & tạp chí": "Open Auctions & Journal",

  // Orders & Fulfillment Panel
  "Tất cả trạng thái": "All Statuses",
  "Không còn đơn chờ tạo vận đơn": "No orders awaiting dispatch",
  "Kênh đơn hàng": "Order channels",
  "Bàn Tạo vận đơn Giao vận Blindbox": "Blindbox Shipment Dispatch Workbench",
  "Chọn đơn đã thanh toán hoặc COD đã xác nhận, gán hãng vận chuyển và sinh mã vận đơn tức thì.":
    "Select a paid or confirmed COD order, assign a carrier, and generate a tracking code instantly.",
  "Đơn hàng sẵn sàng giao": "Ready-to-Ship Order",
  "Chọn đơn hàng sẵn sàng tạo vận đơn": "Select order ready for shipment dispatch",
  "Chọn đơn vị vận chuyển": "Select shipping carrier",
  "Mã vận đơn đối tác": "Carrier Tracking Code",
  "Tự động sinh mã vận đơn": "Auto-generate tracking code",
  "Tạo mã": "Generate",
  "Tìm mã đơn, khách hàng hoặc mã SKU…": "Search order #, customer, or SKU…",
  "Tìm đơn hàng Blindbox": "Search Blindbox orders",
  "Lọc trạng thái đơn Blindbox": "Filter Blindbox order status",
  "Mã đơn & Thời gian": "Order # & Timestamp",
  "Khách hàng": "Customer",
  "Sản phẩm / SKU": "Items / SKU",
  "Vận đơn": "Shipment",
  "Chọn tạo vận đơn": "Select to Dispatch",
  "Không tìm thấy đơn hàng Blindbox nào khớp bộ lọc hiện tại.":
    "No Blindbox orders match the current filter.",
  "Tìm mã đơn C2C, tên sản phẩm hoặc người mua…":
    "Search C2C order #, item title, or buyer…",
  "Tìm đơn hàng Sàn đồ cũ C2C": "Search C2C Marketplace orders",
  "Lọc trạng thái đơn Sàn đồ cũ": "Filter Marketplace order status",
  "Mã đơn C2C": "C2C Order #",
  "Món đồ kiểm định": "Verified Item",
  "Phương thức & TT": "Method & Payment",
  "Không tìm thấy đơn hàng Sàn đồ cũ nào phù hợp.":
    "No Marketplace orders match the current filter.",

  // Moderation Panel
  "1–3 · Tem nhãn & Mã serial": "1–3 · Brand Tags & Serial Numbers",
  "4–6 · Đường may, khóa & form dáng": "4–6 · Stitching, Hardware & Structure",
  "7–9 · Đối chiếu ảnh khuyết điểm thật": "7–9 · Upfront Macro Flaw Verification",
  "10–12 · Xếp hạng Cond & Giá đề xuất": "10–12 · Cond Grading & Pricing Check",
  "Đạt chuẩn kiểm định 12 bước và hình ảnh rõ nét":
    "Passes 12-step verification with clear inspection photos",
  "Cần bổ sung ảnh cận cảnh tem nhãn và mô tả khuyết điểm":
    "Requires close-up tag photos and clearer flaw disclosure",
  "Không đáp ứng tiêu chuẩn chất lượng đăng bán Hype2Hand":
    "Does not meet Hype2Hand listing quality standards",
  "Quy chuẩn Kiểm định C2C 12 bước Hype2Hand":
    "Hype2Hand 12-Step C2C Verification Standard",
  "Mọi quyết định tự động lưu AuditEvent": "Every decision auto-logs to AuditEvent",
  "Lọc trạng thái kiểm duyệt": "Filter moderation status",
  "Tìm tên tin đăng, người bán, danh mục…":
    "Search listing title, seller, or category…",
  "Tìm tin đăng cần kiểm duyệt": "Search listings to moderate",
  "Ghi chú kiểm duyệt & mẫu lý do nhanh (ghi nhận trực tiếp vào nhật ký kiểm toán)":
    "Moderation note & quick-reason templates (recorded directly in the audit trail)",
  "Xóa ghi chú": "Clear note",
  "Nhập lý do duyệt / yêu cầu sửa / từ chối (tối thiểu 3 ký tự)…":
    "Enter approval, change request, or rejection reason (min 3 characters)…",
  "Không có tin đăng nào trong mục này": "No listings in this queue",
  "Chuyển sang bộ lọc khác để xem lịch sử tin đã duyệt hoặc đã từ chối.":
    "Switch filter tabs to inspect previously approved or rejected listings.",
  "Giá đề xuất": "Asking Price",
  "Khuyết điểm người bán khai báo:": "Seller-Disclosed Defects:",
  "Kết quả thẩm định gần nhất": "Latest Review Decision",
  "Duyệt mở bán": "Approve Listing",

  // Inventory Panel
  "Nhập bổ sung định mức kho định kỳ": "Scheduled warehouse stock replenishment",
  "Chọn mã SKU Blindbox cần điều chỉnh": "Select Blindbox SKU to adjust",
  "Điều chỉnh tồn kho Blindbox": "Blindbox inventory adjustment",
  "Tổng hợp tồn kho Blindbox": "Blindbox inventory summary",
  "SKU Blindbox đang mở": "Active Blindbox SKUs",
  "Định mức cảnh báo ≤ 5 hộp": "Low-stock alert at ≤ 5 boxes",
  "Tổng tồn trên kho": "Total Units On Hand",
  "Khả dụng bán ngay": "Available to Sell",
  "Sẵn sàng xuất": "Ready to Ship",
  "SKU cảnh báo sắp hết": "Low-Stock SKUs",
  "Cần bổ sung ngay": "Restock Now",
  "Điều chỉnh nhanh từng SKU hoặc đặt số tồn thực tế sau kiểm kê — mọi thao tác đều lưu nhật ký kiểm toán.":
    "Quickly increment/decrement stock or set exact audited counts — every change logs to the audit trail.",
  "Phiên bản tiêu chuẩn": "Standard Edition",
  "Đặt mức": "Set Stock",
  "Phiếu Điều chỉnh Tồn kho kèm Lý do Kiểm toán":
    "Audited Stock Adjustment Form",
  "Mã SKU Blindbox": "Blindbox SKU",
  "Chọn mã SKU điều chỉnh tồn kho": "Select SKU for stock adjustment",
  "+12 hoặc -3": "+12 or -3",
  "Lý do ghi nhận kiểm toán": "Audit Trail Reason",
  "Ghi nhận kho": "Apply Adjustment",
  "Cơ cấu 10 danh mục Sàn đồ cũ": "10-Category Marketplace Breakdown",
  "Tổng hợp số lượng món hàng mở bán và đơn giá trung bình toàn sàn":
    "Active secondhand listing counts and average prices across all categories",

  // Auction Ops & Editorial Journal Panel
  "Chế độ chỉ xem dành cho Vận hành Kho — theo dõi lịch phiên và lô sắp chốt để chuẩn bị vật tư đóng gói sau phiên.":
    "Read-only Warehouse view — monitor session schedules and closing lots to stage post-auction packaging.",
  "Chế độ Giám sát tuân thủ dành cho Kiểm duyệt viên — theo dõi tình trạng 5 phòng đấu giá, 20 lô hàng và tương tác Tạp chí H²H.":
    "Moderator compliance view — oversee all 5 auction rooms, 20 lots, and H²H Editorial Journal engagement.",
  "Trung tâm giám sát trực tiếp 5 phòng đấu giá C2C, 20 lô hàng hoạt động, cọc tham gia và lượt trả giá theo thời gian thực.":
    "Live oversight of all 5 C2C auction rooms, 20 active lots, room deposits, and real-time bidding activity.",
  "Chỉ xem · Phối hợp kho": "Read-Only · Warehouse Prep",
  "Chỉ số phiên đấu giá": "Auction operations metrics",
  "Phòng đấu giá": "Auction Rooms",
  "Phòng đang mở / Tổng phòng": "Live / Total rooms",
  "Lô hàng trên sàn": "Active Auction Lots",
  "Định danh theo từng phiên": "Indexed per session",
  "Tổng lượt trả giá": "Total Bids Placed",
  "Ghi nhận chống gian lận": "Anti-shill verified",
  "Đơn & GMV Đấu giá": "Auction Orders & GMV",
  "Bảo vệ bằng Escrow 48h": "Protected by 48h Escrow",
  "Xem tất cả 5 phòng": "Show All 5 Rooms",
  "Số lô": "Lots",
  "Lượt giá": "Bids",
  "Cọc phòng": "Entry Deposit",
  "Theo dõi giá khởi điểm, giá hiện tại, lượt trả giá và yêu cầu đặt cọc từng lô":
    "Track opening bids, leading prices, bid counts, and deposit rules per lot",
  "Tìm tên lô, người bán…": "Search lot title or seller…",
  "Tìm lô đấu giá": "Search auction lots",
  "Lọc theo phòng đấu giá": "Filter by auction room",
  "Lô hàng & Phòng": "Lot & Room",
  "Người bán & Cond": "Seller & Cond",
  "Cọc lô / Bước giá": "Deposit / Step",
  "10% chốt": "10% hammer",
  "Không có lô hàng đấu giá nào phù hợp bộ lọc.":
    "No auction lots match the current filter.",
  "Theo dõi lượt xem, lượt thích và thảo luận của cộng đồng trên các bài biên tập":
    "Monitor views, likes, and community discussions on editorial articles",

  // Governance & RBAC Audit Panel
  "Tất cả vai trò": "All Roles",
  "Nhân sự nội bộ (RBAC)": "Internal Staff (RBAC)",
  "Quản trị Điều hành (ADMIN)": "Executive Control (ADMIN)",
  "Vận hành Kho (SHOP_OPERATOR)": "Warehouse Ops (SHOP_OPERATOR)",
  "Kiểm duyệt viên (MODERATOR)": "Moderator (MODERATOR)",
  "Thành viên phổ thông": "Standard Members",
  "Tất cả hành động kiểm toán": "All Audit Actions",
  "Tổng hợp phân quyền và kiểm toán": "RBAC and audit governance summary",
  "Tổng tài khoản hệ thống": "Total Platform Accounts",
  "Nhân sự RBAC nội bộ": "Internal RBAC Staff",
  "3 nhóm quyền": "3 Role Tiers",
  "Nhật ký kiểm toán bất biến": "Immutable Audit Events",
  "Chỉ ghi thêm": "Append-Only",
  "Lưu đầy đủ tác nhân & lý do": "Captures actor, diff & reason",
  "Tuân thủ Luật 91/2025/QH15": "Law 91/2025/QH15 Compliance",
  "Cô lập API": "Strict API Isolation",
  "Chặn 403 chéo vai trò": "Cross-role 403 enforced",
  "Chế độ xem Quản trị nhân sự và kiểm toán": "RBAC and audit log view switcher",
  "Hiển thị đầy đủ": "Full View",
  "Theo dõi vai trò nhân sự, trạng thái tài khoản, số dư Ví H²H và vé đấu giá":
    "Inspect staff roles, account status, H²H Wallet balances, and session passes",
  "Tìm tên hoặc email…": "Search name or email…",
  "Tìm người dùng trong danh bạ RBAC": "Search RBAC user directory",
  "Lọc người dùng theo vai trò RBAC": "Filter users by RBAC role",
  "Vai trò RBAC": "RBAC Roles",
  "Ví H²H & Escrow": "H²H Wallet & Escrow",
  "Vé phiên": "Passes",
  "Ngày tham gia": "Joined",
  "Đang hoạt động": "Active",
  "Không tìm thấy tài khoản nào khớp bộ lọc RBAC.":
    "No accounts match the selected RBAC filter.",
  "Truy vết theo thời gian thực mọi thao tác duyệt tin, điều chỉnh tồn kho và tạo vận đơn":
    "Real-time trace of every moderation decision, stock adjustment, and shipment dispatch",
  "Lọc nhật ký theo mã hành động": "Filter audit trail by action code",
  "Chưa có bản ghi kiểm toán nào khớp bộ lọc.":
    "No audit entries match the selected filter.",

  // Wave 2 Luxury-Editorial Studio Overhaul (Bespoke 3D Visuals, Alts, Captions & Strips)
  "RBAC · 3 VAI TRÒ": "RBAC · 3 ROLES",
  "Xác thực phân quyền nội bộ": "Internal RBAC Authentication",
  "Đăng nhập bằng tài khoản nhân sự được cấp quyền để điều phối đơn hàng 3 kênh, kiểm soát tồn kho Blindbox, thẩm định 12 bước và tra cứu nhật ký kiểm toán.":
    "Sign in with an authorized staff account to coordinate 3-channel orders, manage Blindbox inventory, run 12-step inspections, and audit governance logs.",
  "Phiên làm việc được bảo vệ theo chuẩn phân quyền máy chủ RBAC và lưu vết kiểm toán bất biến.":
    "Sessions are enforced by server-side RBAC isolation and immutable audit logging.",
  "Mô hình kiến trúc 3D Trung tâm Vận hành Hype2Hand":
    "3D architectural diorama of Hype2Hand Operations HQ",
  "Biểu tượng 3D khối lăng trụ điều hành trung tâm Hype2Hand":
    "3D Hype2Hand executive prism emblem",
  "Biểu tượng 3D hộp Blindbox niêm phong và máy quét kho vận":
    "3D sealed Blindbox crate and warehouse scanner emblem",
  "Biểu tượng 3D kính lúp quang học UV xưởng kiểm định 12 bước":
    "3D brass UV optical loupe 12-step inspection emblem",
  "Minh họa 3D trung tâm điều hành Admin": "3D Admin executive command artwork",
  "Minh họa 3D kho Blindbox và vận đơn": "3D Blindbox warehouse and dispatch artwork",
  "Minh họa 3D xưởng kiểm định 12 bước": "3D 12-step verification atelier artwork",

  "Đơn giá Trung bình 10 Danh mục Sàn đồ cũ":
    "Average Price Across 10 Marketplace Categories",
  "Xếp hạng theo đơn giá trung bình kèm ảnh danh mục và số lượng sản phẩm mở bán":
    "Ranked by average price with editorial category photography and active item counts",
  "Xếp hạng theo đơn giá trung bình kèm ảnh danh mục và số lượng mở bán":
    "Ranked by average price with category photography and active counts",
  "Đơn giá 10 danh mục Sàn đồ cũ": "10-Category Marketplace Avg Pricing",
  "Đơn giá & Tồn hàng 10 danh mục Sàn đồ cũ":
    "10-Category Marketplace Pricing & Inventory",

  "Theo dõi đồng bộ GMV 3 kênh, năng lực kho Blindbox, hàng đợi kiểm định 12 bước và nhật ký kiểm toán RBAC theo thời gian thực.":
    "Real-time visibility across 3-channel GMV, Blindbox stock capacity, 12-step inspection queue, and RBAC audit trails.",
  "Điều hướng trực quan 3 trung tâm tác nghiệp":
    "Visual navigation to 3 operational command hubs",
  "Điều phối Vận đơn & Đóng gói": "Fulfillment & Packing Dispatch",
  "Xử lý đơn Blindbox B2C & Sàn đồ cũ C2C":
    "Process B2C Blindbox & C2C Marketplace orders",
  "Hộp đóng gói carton không rác nhựa Hype2Hand":
    "Hype2Hand zero-plastic recycled kraft packaging",
  "Xưởng Kiểm định C2C 12 bước": "12-Step C2C Inspection Atelier",
  "Thẩm định tem nhãn, đường may và phân hạng Cond":
    "Inspect tags, stitching, and certified Cond grades",
  "Bàn kiểm định quang học UV 12 bước Hype2Hand":
    "Hype2Hand 12-step UV optical inspection bench",
  "Kho Phân quyền & Nhật ký RBAC": "RBAC Vault & Audit Ledger",
  "Kiểm soát 3 nhóm quyền và nhật ký bất biến":
    "Govern 3 role tiers and immutable audit history",
  "Khối khóa titan RBAC và chuỗi kiểm toán bất biến":
    "Titanium RBAC vault dial and immutable audit blocks",
  "Khối lăng trụ 3D điều hành đa kênh Hype2Hand":
    "Hype2Hand 3D multi-channel command prism",
  "Bộ hộp Blindbox carton niêm phong terracotta và máy quét mã vạch kho Hype2Hand":
    "Terracotta-sealed kraft Blindbox crates and Hype2Hand warehouse barcode scanner",
  "Kính lúp quang học UV đồng thau kiểm định vải denim và máy ảnh cổ điển Hype2Hand":
    "Brushed-brass UV optical loupe inspecting selvedge denim and vintage 35mm camera",

  "Quy chuẩn đóng gói không rác nhựa H²H · SLA 24h":
    "H²H Zero-Plastic Eco-Packaging Standard · 24h SLA",
  "Tài liệu đối chiếu nhanh tại bàn đóng gói trước khi bàn giao vận đơn đối tác":
    "Quick bench reference before handing sealed shipments over to partner carriers",
  "Chuẩn hộp carton tái chế và khuôn bế niêm phong dành cho mọi mã SKU Blindbox xuất kho":
    "Recycled FSC kraft carton and tamper-seal dieline standard for all Blindbox SKU dispatches",
  "Carton tái chế FSC": "FSC Recycled Kraft",
  "Tem niêm phong QR": "QR Tamper Seal",
  "Giấy tổ ong 0% nilon": "0% Plastic Honeycomb",
  "FSC · 0% Nhựa": "FSC · 0% Plastic",
  "0% Nhựa": "0% Plastic",
  "Mẫu hộp Blindbox carton 3D niêm phong Hype2Hand":
    "3D sealed Hype2Hand kraft Blindbox carton specimen",
  "Hộp thành phẩm & Tem niêm phong bảo chứng":
    "Finished Carton & Tamper-Evident Guarantee Seal",
  "Bản vẽ khuôn bế hộp đóng gói tiêu chuẩn Hype2Hand":
    "Hype2Hand standard shipping box dieline blueprint",
  "Khuôn bế gấp nắp không dùng băng keo nhựa":
    "Interlocking Flap Dieline · Zero Plastic Tape",

  "Ảnh thực tế và phân hạng Cond khai báo cần kiểm tra trước khi mở bán":
    "Real seller photos and declared Cond grades awaiting pre-listing verification",
  "Mở bàn kiểm duyệt": "Open Moderation Desk",

  "Đóng gói không rác nhựa · SLA 24h": "Zero-Plastic Eco-Pack · 24h SLA",
  "Chọn đơn đã thanh toán hoặc COD đã xác nhận, gán hãng vận chuyển và sinh mã vận đơn đối tác tức thì.":
    "Select a paid or confirmed COD order, assign a carrier, and generate a partner tracking code instantly.",
  "Hộp Blindbox niêm phong và máy quét vận đơn":
    "Sealed Blindbox crates and shipping scanner",
  "Bao bì carton tái chế không nhựa Hype2Hand":
    "Hype2Hand plastic-free recycled kraft packaging",
  "Kính lúp quang học UV kiểm định vải denim và máy ảnh cổ điển":
    "UV optical loupe inspecting denim weave and vintage film camera",

  "Kho Phân quyền RBAC & Nhật ký Kiểm toán Bất biến":
    "RBAC Permissions Vault & Immutable Audit Ledger",
  "Cô lập chặt chẽ 3 vai trò nhân sự nội bộ ở tầng máy chủ, giám sát số dư ví Escrow và lưu vết chỉ ghi thêm mọi quyết định vận hành.":
    "Strict server-side isolation across 3 internal staff roles, Escrow wallet oversight, and append-only operational audit trails.",
  "Núm khóa titan RBAC cùng 3 vòng phân quyền và khối nhật ký kiểm toán bất biến":
    "Titanium RBAC vault dial with 3 interlocking role rings and immutable audit blocks",

  // Backend Constants & Seeded Operations Demo Data (Listings, Reviews & Audit Events)
  "Khách hàng H²H": "H²H Customer",
  "Hệ thống H²H": "H²H System",
  "Mới 10/10": "Brand New 10/10",
  "Sneaker Cổ Điển (Size EU 38–40)": "Classic Sneakers (Size EU 38–40)",

  "Áo Khoác Denim Selvedge Thập Niên 90 · Lô Kiểm Định #01":
    "90s Selvedge Denim Jacket · Inspection Lot #01",
  "Áo khoác denim selvedge 14oz thập niên 90, form boxy cổ điển, đã giặt enzyme và hấp hơi nước 120°C.":
    "1990s 14oz selvedge denim jacket in classic boxy fit, enzyme-washed and 120°C steam-sanitized.",
  "Phai bạc tự nhiên nhẹ ở gấu tay; cúc đồng nguyên bản đầy đủ, không sờn rách.":
    "Light natural fade along cuffs; all original brass buttons intact with zero tears.",
  "Áo khoác denim size L, tag kiểm định mùi & đường may":
    "Size L denim jacket, odor & stitching inspection tag",
  "Ký gửi từ nhà sưu tầm workwear TP.HCM, đủ 6 góc ảnh thật.":
    "Consigned by a Ho Chi Minh City workwear collector with all 6 studio angles.",

  "Máy Ảnh Film Olympus Trip 35 · Lô Kiểm Định #02":
    "Olympus Trip 35 Film Camera · Inspection Lot #02",
  "Máy ảnh film 35mm Olympus Trip 35 ống kính D.Zuiko 40mm f/2.8, cơ tốc hoạt động mượt không cần pin.":
    "Olympus Trip 35 35mm film camera with D.Zuiko 40mm f/2.8 lens; battery-free mechanical shutter operates smoothly.",
  "Vòng đo sáng selenium còn nhạy cờ đỏ; trầy dăm nhẹ mặt đáy body, thấu kính sạch không mốc rễ.":
    "Selenium light meter triggers red flag reliably; light hairline scuffs on baseplate, crystal-clear lens with zero fungus.",
  "Thân máy Olympus Trip 35, nắp lens kim loại zin, dây đeo cổ tay da":
    "Olympus Trip 35 body, original metal lens cap, leather wrist strap",
  "Bảo dưỡng lau kính tại xưởng retro quận 3, kèm ảnh test cuộn film gần nhất.":
    "Optics serviced at District 3 retro workshop with recent film roll test frames.",

  "Túi Messenger Patchwork Denim 1/1 · Lô Kiểm Định #03":
    "1/1 Patchwork Denim Messenger Bag · Inspection Lot #03",
  "Túi đeo chéo thủ công độc bản 1/1 tái chế từ quần jean cũ và lớp lót canvas dư xưởng, vừa laptop 14 inch.":
    "One-of-a-kind 1/1 handcrafted crossbody bag reworked from salvaged denim and deadstock canvas lining; fits a 14-inch laptop.",
  "Ghép thủ công từ 3 mảnh denim wash khác sắc độ; khóa đồng YKK cũ hoạt động trơn.":
    "Hand-pieced from 3 contrasting denim washes; reclaimed brass YKK zipper runs smoothly.",
  "Túi messenger 1/1, dây đeo bản rộng tháo rời, phiếu nguồn gốc vật liệu tái chế":
    "1/1 messenger bag, detachable wide strap, upcycled material provenance card",
  "Sản xuất thủ công tại xưởng Denim Rework Studio, đã khử khuẩn UV-C nội thất túi.":
    "Hand-sewn at Denim Rework Studio with full interior UV-C sanitization.",

  "Đồng Hồ Casio Databank Vintage 1994 · Lô Kiểm Định #04":
    "1994 Vintage Casio Databank Watch · Inspection Lot #04",
  "Đồng hồ điện tử Casio Databank phím bấm cổ điển năm 1994, vỏ nhựa mạ bạc nguyên bản đã vệ sinh siêu âm.":
    "Classic 1994 keypad Casio Databank digital watch in original silver-tone resin case, ultrasonically cleaned.",
  "Mặt nhựa có vết xước mảnh góc 2 giờ; phím bấm và đèn nền hoạt động đủ, đã thay pin mới.":
    "Fine hairline scratch on acrylic crystal at 2 o'clock; all buttons and backlight work properly with fresh battery.",
  "Đồng hồ Casio Databank, hộp giấy kraft bảo vệ, phiếu kiểm tra gioăng":
    "Casio Databank watch, protective kraft box, gasket inspection slip",
  "Sưu tầm từ lô phụ kiện điện tử Nhật cũ, chưa kiểm định chống nước sâu.":
    "Sourced from a vintage Japanese electronics lot; deep water resistance untested.",

  "Áo Hoodie Streetwear Không Rõ Nguồn · Hồ Sơ #R01":
    "Unverified Streetwear Hoodie · Case #R01",
  "Áo hoodie streetwear màu xám wash cũ, người bán khai báo đã qua sử dụng nhiều lần.":
    "Washed heather-grey streetwear hoodie; seller reports heavy prior wear.",
  "Chưa chụp cận cảnh nhãn cổ và đường may nách.":
    "Missing close-up photos of neck label and underarm seams.",
  "Chỉ gồm áo hoodie, không kèm tag hay túi bảo quản":
    "Hoodie only; no tags or garment storage bag included",
  "Chưa bổ sung thông tin nguồn gốc kiểm định.":
    "Provenance verification details not yet supplied.",
  "Thiếu ảnh cận cảnh tem nhãn và lỗi bề mặt theo chuẩn 12 bước H²H":
    "Missing close-up tag and surface-flaw photos required by H²H 12-step standard",

  "Tai Nghe Retro Chưa Test Kênh Âm · Hồ Sơ #R02":
    "Untested Retro On-Ear Headphones · Case #R02",
  "Tai nghe chụp tai cổ điển jack 3.5mm ngoại hình nguyên bản nhưng chưa xác nhận chất lượng âm thanh.":
    "Classic 3.5mm wired headphones with original exterior, audio output unverified.",
  "Mút tai nghe đã bong, chưa kiểm tra cân bằng hai kênh L/R.":
    "Foam earpads degraded; left/right channel balance not yet tested.",
  "Tai nghe chụp tai, không kèm mút thay thế":
    "On-ear headphones only, replacement earpads not included",
  "Ký gửi lẻ chưa qua kiểm định chức năng.":
    "Individual consignment pending functional audio diagnostics.",
  "Chưa đạt kiểm định chức năng âm thanh trước khi niêm yết":
    "Failed pre-listing functional audio verification",

  // Seeded AuditEvent Reasons
  "Đối soát phân quyền 3 vai trò ADMIN / SHOP_OPERATOR / MODERATOR và mức thuế C2C 1.5% theo NĐ 117/2025":
    "Audited 3-role RBAC matrix (ADMIN / SHOP_OPERATOR / MODERATOR) and 1.5% C2C tax rate under Decree 117/2025",
  "Tạo vận đơn GHN-H2H-260401 và bàn giao hãng vận chuyển GHN cho đơn H2H-BB-2026-0006":
    "Created shipment GHN-H2H-260401 and handed order H2H-BB-2026-0006 over to carrier GHN",
  "Xuất kho kiểm kê 2 hộp Blindbox Sưu tầm Độc bản (kích hoạt cảnh báo tồn thấp <= 5)":
    "Dispatched 2 One-of-a-Kind Collectibles Blindboxes during stock audit (triggered low-stock alert <= 5)",
  "Đạt chuẩn kiểm định 12 bước: đủ ảnh cận cảnh, phân hạng Cond chính xác và minh bạch khuyết điểm":
    "Passed 12-step inspection: macro photos complete, accurate Cond grade, and transparent flaw disclosure",
  "Nhập bổ sung 4 hộp Blindbox Streetwear & Vintage sau chu trình khử khuẩn UV-C":
    "Restocked 4 Streetwear & Vintage Blindboxes following UV-C sanitization cycle",
  "Rà soát định kỳ giữ chỗ tồn kho hết hạn — toàn bộ tồn kho đã khớp sổ cái":
    "Scheduled expired reservation sweep — all inventory balances reconciled with ledger",

  // Seeded Staff & Community Display Names (losslessly restored on EN -> VI)
  "Quản trị H²H": "H²H Admin",
  "Vận hành H²H": "H²H Operations",
  "Kiểm duyệt H²H": "H²H Moderator",
  "An Nhiên": "An Nhien",
  "Bảo Bình": "Bao Binh",
  "Duy Dũng": "Duy Dung",
  "Linh Trần": "Linh Tran",
  "Minh Thư": "Minh Thu",
  "Ngọc Lan": "Ngoc Lan",
  "Quốc Minh": "Quoc Minh",

  // =========================================================================
  // 9. ALL 140 Base Product Titles (200 Marketplace + 200 Auction Listings)
  // =========================================================================
  // Jewelry & Upcycled Metal (10 + 3 demo + 1 curated auction)
  "Nhẫn Bạc 925 Tái Chế Sài Gòn": "Saigon Upcycled 925 Sterling Silver Ring",
  "Dây Chuyền Mặt Đồng Hồ Cơ Hỏng": "Salvaged Mechanical Watch-Face Pendant Necklace",
  "Khuyên Tai Thủy Tinh Biển Mài Mòn": "Tumbled Sea-Glass Drop Earrings",
  "Vòng Tay Xích Xe Đạp Mạ Titan": "Titanium-Plated Bicycle Chain Bracelet",
  "Ghim Cài Áo Đồng Thau Thập Niên 90": "90s Vintage Brass Lapel Brooch",
  "Mặt Dây Chuyền Mảnh Gốm Vỡ Kintsugi": "Kintsugi Ceramic Shard Pendant",
  "Lắc Tay Hạt Gỗ Sồi Tái Sinh": "Reclaimed Oak Bead Wrist Bracelet",
  "Nhẫn Thìa Bạc Cổ Khắc Tay": "Hand-Engraved Vintage Silver Spoon Ring",
  "Vòng Cổ Ngọc Trai Vintage Sưu Tầm": "Collector Vintage Pearl Necklace",
  "Set Khuyên & Nhẫn Nhôm Tái Chế Tối Giản": "Minimalist Recycled Aluminum Ring & Earring Set",
  "Nhẫn bạc 925 tái chế thủ công": "Handcrafted Recycled 925 Silver Ring",
  "Khuyên tai thủy tinh biển": "Handcrafted Sea-Glass Earrings",
  "Vòng tay xích xe đạp tái sinh": "Upcycled Bicycle Chain Bracelet",
  "Nhẫn Bạc Thái 925 Khắc Họa Tiết Cổ Điển 1998":
    "1998 Engraved Thai 925 Sterling Silver Vintage Ring",

  // Retro Toys & Figures (10 + 3 demo + 1 curated auction)
  "Hộp Xe Sắt Die-Cast Thập Niên 90": "90s Die-Cast Metal Car Box Set",
  "Mô Hình Robot Biến Hình Secondhand": "Pre-Loved Transforming Mecha Figure",
  "Búp Bê Sứ & Nhựa Vinyl Cổ Tuyển Chọn": "Curated Vintage Porcelain & Vinyl Doll",
  "Hộp Lego & Gạch Xếp Hình Đã Vệ Sinh": "Sanitized Pre-Loved Lego & Bricks Box",
  "Mô Hình Nhân Vật Anime Cũ Không Hộp": "Loose Vintage Anime Character Figure",
  "Con Quay Gỗ & Đồ Chơi Dân Gian Xưa": "Traditional Wooden Spinning Top & Folk Toys",
  "Tàu Hỏa Mini Chạy Cót Sắt Tây": "Vintage Tinplate Wind-Up Mini Train",
  "Mô Hình Khủng Long Nhựa Đặc Vintage": "Vintage Solid-PVC Dinosaur Figure",
  "Bộ Cờ Vua Gỗ Sồi Cũ Đánh Bóng Lại": "Refinished Pre-Loved Oak Chess Set",
  "Hộp Capsule Gashapon Nhật Đời Đầu": "First-Run Japanese Gashapon Capsule Set",
  "Mô hình xe sắt die-cast": "Vintage Die-Cast Metal Car Model",
  "Robot biến hình đời cũ": "Classic Transforming Robot Toy",
  "Bộ xếp hình gỗ đã qua sử dụng": "Pre-Loved Wooden Building Blocks Set",
  "Mô Hình Gundam MG RX-78-2 Phiên Bản Kỷ Niệm Đã Ráp Hoàn Thiện":
    "Built Bandai MG RX-78-2 Anniversary Gundam 1/100 Model",

  // Vintage Fashion & Streetwear 2Hand (10 + 3 demo + 1 curated auction)
  "Hộp Áo Thun Graphic Band Nhạc 90s": "90s Band Graphic Vintage Tee Box",
  "Áo Sơ Mi Flannel Kẻ Caro Mỹ Cũ": "Pre-Loved American Plaid Flannel Shirt",
  "Áo Khoác Gió Track Jacket Retro": "Retro Windbreaker Track Jacket",
  "Quần Jean Levi's Cũ Tuyển Dáng Suông": "Curated Vintage Straight-Fit Levi's Jeans",
  "Khăn Lụa Bandana Nhật Bản Vintage": "Vintage Japanese Silk Bandana Scarf",
  "Mũ Lưỡi Trai Workwear Thêu Cổ": "Embroidered Vintage Workwear Cap",
  "Áo Len Cardigan Dệt Kim Thập Niên 80": "80s Knit Vintage Cardigan Sweater",
  "Áo Hoodie Streetwear Wash Bạc Tự Nhiên": "Naturally Sun-Faded Streetwear Hoodie",
  "Áo Polo Thể Thao Cổ Điển Tuyển Chọn": "Curated Classic Athletic Polo Shirt",
  "Giày Sneaker Canvas Secondhand Tuyển Chọn": "Curated Pre-Loved Canvas Sneakers",
  "Áo khoác denim thập niên 90": "90s Vintage Denim Jacket",
  "Sneaker canvas phối màu cũ": "Pre-Loved Colorblock Canvas Sneakers",
  "Sơ mi flannel vintage": "Vintage Plaid Flannel Shirt",
  "Áo Khoác Bomber Jacket Vintage Thêu Lưng Size L Tuyển Chọn":
    "Curated 90s Embroidered-Back Vintage Bomber Jacket (Size L)",

  // Upcycled Denim & Leather Bags (10 + 3 demo + 1 curated auction)
  "Túi Tote May Ghép Vải Jean Cũ": "Patchwork Upcycled Denim Tote Bag",
  "Ví Gập Da Bò Thật Tái Chế Thủ Công": "Handcrafted Upcycled Full-Grain Leather Bifold Wallet",
  "Túi Đeo Chéo Messenger Bạt Xe Tải Cũ": "Reclaimed Truck-Tarp Messenger Crossbody Bag",
  "Balo Mini Patchwork Denim Xanh Chàm": "Indigo Patchwork Denim Mini Backpack",
  "Túi Đựng Bình Nước Từ Ống Quần Jean": "Upcycled Jean-Leg Water Bottle Sling",
  "Bao Da Đựng Thẻ Tái Chế Vụn Da Xưởng": "Workshop-Scrap Upcycled Leather Card Holder",
  "Túi Bao Tử Vải Dù Quân Đội Cũ": "Surplus Military Parachute-Nylon Waist Bag",
  "Dây Đeo Máy Ảnh Bện Da & Dây Thừng Cũ": "Braided Reclaimed Leather & Rope Camera Strap",
  "Túi Clutch Vải Thổ Cẩm Phối Denim Cũ": "Brocade & Reclaimed Denim Clutch Bag",
  "Móc Khóa Charm Da Dập Nổi Tái Sinh": "Embossed Reborn Leather Charm Keychain",
  "Túi patchwork denim tái sinh": "Reborn Patchwork Denim Bag",
  "Tote canvas tái sử dụng": "Reclaimed Deadstock Canvas Tote",
  "Ví gập da tái chế": "Upcycled Leather Bifold Wallet",
  "Túi Tote & Đeo Chéo Patchwork Từ 4 Quần Levi's Cũ":
    "1-of-1 Patchwork Tote & Crossbody from 4 Vintage Levi's Jeans",

  // Vintage Watches, Eyewear & Accessories (10 + 3 demo + 2 curated auctions)
  "Đồng Hồ Điện Tử Casio Vintage Phục Chế": "Restored Vintage Casio Digital Watch",
  "Đồng Hồ Kim Mặt Vuông Dây Da Cũ": "Vintage Square-Dial Analog Leather Watch",
  "Kính Râm Gọng Đồi Mồi Thập Niên 90": "90s Tortoiseshell Acetate Sunglasses",
  "Kính Gọng Kim Loại Mảnh Retro Nhật": "Japanese Retro Slim Metal-Frame Eyeglasses",
  "Đồng Hồ Quả Quýt Bỏ Túi Vỏ Đồng Cũ": "Antique Brass-Case Mechanical Pocket Watch",
  "Dây Đồng Hồ Da & Vải Canvas Tái Chế": "Upcycled Leather & Canvas Watch Strap",
  "Kẹp Cà Vạt & Khuy Măng Sét Cổ Điển": "Classic Vintage Tie Bar & Cufflinks Set",
  "Hộp Đựng Kính Da Bò Cũ Lót Nhung": "Velvet-Lined Vintage Cowhide Eyewear Case",
  "Kính Bảo Hộ Gọng Trong Phong Cách Y2K": "Y2K Clear-Frame Protective Eyewear",
  "Đồng Hồ Treo Tường Mini Máy Nhật Cũ": "Vintage Japanese-Movement Mini Wall Clock",
  "Đồng hồ cổ điển đã kiểm tra": "Serviced Classic Vintage Wristwatch",
  "Kính gọng kim loại vintage": "Vintage Metal-Frame Glasses",
  "Đồng hồ điện tử retro": "Retro Digital Quartz Watch",
  "Đồng Hồ Cơ Seiko 5 Automatic Mặt Xanh Thập Niên 80":
    "80s Seiko 5 Automatic Blue-Dial Mechanical Watch",
  "Kính Râm Ray-Ban Wayfarer Gọng Đồi Mồi Đời Đầu":
    "Early-Edition Tortoiseshell Ray-Ban Wayfarer Sunglasses",

  // Retro Tech & Gaming (10 + 3 demo + 2 curated auctions)
  "Băng Game Handheld 8-bit/16-bit Cũ": "Pre-Owned 8-Bit / 16-Bit Handheld Cartridge",
  "Máy Nghe Nhạc MP3 & Walkman Cũ Đã Test": "Tested Pre-Owned MP3 & Walkman Player",
  "Máy Ảnh Film Point-and-Shoot Cũ Tuyển": "Curated Pre-Owned Point-and-Shoot Film Camera",
  "Máy Tính Bỏ Túi Khoa Học Vintage Nhật": "Vintage Japanese Scientific Pocket Calculator",
  "Tai Nghe Chụp Tai Foam Cam Thập Niên 90": "90s Orange-Foam Retro On-Ear Headphones",
  "Ống Kính MF Ngàm Cổ & Filter Kính Cũ": "Vintage Manual-Focus Lens & Glass Filter",
  "Tay Cầm Game Cổng Cổ Sưu Tầm": "Collector Legacy-Port Retro Gamepad",
  "Đèn Flash Máy Ảnh Cơ Cổ Đã Kiểm Định": "Tested Vintage Manual Camera Flash Unit",
  "Chuột Bi Lăn & Phím Cơ Cổ Phục Hồi": "Restored Vintage Trackball & Mechanical Keyboard",
  "Hộp Linh Kiện & Bút Chạm PDA Retro": "Retro PDA Stylus & Parts Kit",
  "Máy nghe nhạc MP3 đời cũ": "Classic Pocket MP3 Music Player",
  "Máy ảnh compact film": "Compact 35mm Film Camera",
  "Tay cầm game retro": "Retro Wired Gamepad",
  "Máy Chơi Game Game Boy Advance SP AGS-101 Đã Bảo Dưỡng":
    "Serviced Nintendo Game Boy Advance SP AGS-101 Handheld",
  "Máy Ảnh Film Pentax K1000 Kèm Ống Kính 50mm f/2":
    "Pentax K1000 35mm SLR Film Camera with SMC 50mm f/2 Lens",

  // Ceramics & Upcycled Decor (10 + 3 demo + 1 curated auction)
  "Cốc Gốm Nhật Men Hỏa Biến Tuyển Chọn": "Curated Japanese Tenmoku Glaze Ceramic Mug",
  "Lọ Hoa Thủy Tinh Chai Rượu Tái Chế": "Upcycled Wine-Bottle Glass Flower Vase",
  "Đĩa Sứ Vẽ Tay Biên Hòa & Lái Thiêu Xưa":
    "Antique Hand-Painted Bien Hoa & Lai Thieu Porcelain Plate",
  "Nến Thơm Đổ Trong Ly Gốm Vỡ Kintsugi": "Scented Soy Candle in Kintsugi Ceramic Cup",
  "Đèn Ngủ Bàn Làm Từ Ống Đồng & Gỗ Cũ": "Reclaimed Copper-Pipe & Wood Bedside Lamp",
  "Tượng Gốm Mini Động Vật Nhật Secondhand": "Pre-Loved Japanese Ceramic Animal Mini Figurine",
  "Khay Đựng Trang Sức Gỗ Thông Pallet": "Reclaimed Pine-Pallet Jewelry Catchall Tray",
  "Chuông Gió Vỏ Sò & Mảnh Sứ Tái Chế": "Seashell & Upcycled Porcelain Shard Wind Chime",
  "Chậu Cây Mini Đất Nung Cũ Sơn Phủ": "Hand-Finished Vintage Terracotta Mini Planter",
  "Khung Ảnh Gỗ Gụ Cũ Chạm Khắc Nhẹ": "Lightly Carved Vintage Mahogany Photo Frame",
  "Bình gốm decor tuyển chọn": "Curated Vintage Ceramic Decor Vase",
  "Đèn bàn từ gỗ tái sử dụng": "Reclaimed-Wood Table Lamp",
  "Khay gỗ pallet thủ công": "Handcrafted Reclaimed Pallet Wood Tray",
  "Bình Gốm Lái Thiêu Men Ngọc Vẽ Tay Thập Niên 70":
    "70s Hand-Painted Celadon-Glaze Lai Thieu Ceramic Vase",

  // Used Books, Cassettes & Print (10 + 3 demo + 1 curated auction)
  "Băng Cassette Nhạc Pop/Rock Thập Niên 90": "90s Pop/Rock Audio Cassette Tape",
  "Đĩa CD Nhạc Trịnh & Ballad Quốc Tế Cũ": "Pre-Owned Trinh Cong Son & Classic Ballad CD",
  "Sách Văn Học Bìa Cũ In Trước Năm 2005": "Pre-2005 Vintage-Cover Literary Edition",
  "Truyện Tranh Manga Cũ Bản In Đời Đầu": "First-Printing Vintage Manga Volume",
  "Bộ Bưu Thiếp & Tem Thư Thế Giới Cổ": "Vintage World Postcards & Postage Stamps Set",
  "Tạp Chí Thời Trang & Kiến Trúc Vintage": "Vintage Fashion & Architecture Magazine Issue",
  "Đĩa Than Vinyl 7-Inch Chọn Lọc": "Curated 7-Inch Vinyl Single Record",
  "Băng Đĩa VCD/DVD Phim Kinh Điển Cũ": "Pre-Owned Classic Cinema VCD/DVD Disc",
  "Sổ Tay Giấy Dó Tái Chế Đóng Chỉ Thủ Công": "Hand-Stitched Recycled Do-Paper Notebook",
  "Poster & Vé Xem Phim Giấy Cũ Ép Plastic": "Laminated Vintage Film Poster & Cinema Ticket",
  "Tuyển tập sách và album cũ": "Curated Used Books & Vintage Album Bundle",
  "Đĩa than tuyển chọn": "Curated Pre-Owned Vinyl Record",
  "Máy cassette mini đã kiểm tra": "Tested Vintage Mini Cassette Player",
  "Bộ Đôi Đĩa Than Vinyl 12-inch & Băng Cassette Nhạc Jazz Cũ":
    "Vintage 12-Inch Jazz LP & Original Cassette Collector Duo",

  // Eco Pet Accessories (10 + 3 demo)
  "Vòng Cổ Chó Mèo Vải Denim Tái Chế": "Upcycled Denim Dog & Cat Collar",
  "Đồ Chơi Dây Thừng Bện Vải Cotton Thừa": "Braided Surplus-Cotton Rope Pet Toy",
  "Chuột Nhồi Bông Vải Nỉ Tái Chế Cho Mèo": "Upcycled Felt Plush Mouse Cat Toy",
  "Bát Ăn Gốm Sứ Cũ Dành Riêng Cho Thú Cưng": "Reclaimed Ceramic Pet Feeding Bowl",
  "Áo Yếm Bandana Cho Cún Từ Sơ Mi Cũ": "Upcycled-Shirt Dog Bandana Bib",
  "Thảm Nằm Chắp Vá Vải Len Dạ Tái Sinh": "Reborn Patchwork Wool-Felt Pet Mat",
  "Dây Dắt Chó Bện Dây Leo Núi Đã Kiểm Lực": "Load-Tested Climbing-Rope Dog Leash",
  "Túi Nhặt Phân Vải Dù Tái Chế Kèm Móc": "Upcycled Parachute-Nylon Poop Bag Pouch with Clip",
  "Nhà Lều Mini Vải Bạt Cũ Cho Mèo Con": "Reclaimed Canvas Mini Teepee Tent for Kittens",
  "Bóng Len Nỉ Tự Nhiên Tái Chế Khử Khuẩn": "Sanitized Recycled Natural Wool-Felt Pet Ball",
  "Phụ kiện thú cưng từ vải tái chế": "Upcycled-Fabric Pet Accessory",
  "Ổ nằm thú cưng ghép vải": "Patchwork Upcycled Pet Bed",
  "Dây dắt từ dây leo núi cũ": "Reclaimed Climbing-Rope Pet Leash",

  // Keepsakes, Feng Shui & Reborn Gifts (10 + 3 demo)
  "Hộp Đá Thạch Anh Vụn & Gỗ Trầm Tái Chế": "Tumbled Quartz & Reclaimed Agarwood Gift Box",
  "Bùa Bình An Gấm Thêu & Đồng Xu Cổ": "Embroidered Brocade Peace Charm & Antique Coin",
  "Quả Cầu Thủy Tinh Tái Chế Chạm Khắc Nhẹ": "Lightly Etched Recycled Glass Orb",
  "Tượng Tỳ Hưu & Linh Vật Đồng Đúc Lại": "Recast Bronze Pixiu & Lucky Figurine",
  "Chuỗi Hạt Đá Tự Nhiên Cũ Thanh Tẩy Năng Lượng":
    "Cleansed Pre-Loved Natural Stone Mala Beads",
  "Hộp Thiếc Đựng Kỷ Vật Họa Tiết Sài Gòn Xưa": "Retro Old-Saigon Motif Tin Keepsake Box",
  "Lư Xông Trầm Gốm Cũ Đánh Bóng Thủ Công": "Hand-Polished Vintage Ceramic Incense Burner",
  "Thẻ Bài Gỗ Khắc Chúc May Mắn Tái Sinh": "Reborn Engraved Good-Fortune Wooden Talisman",
  "Chuông Đồng Mini Phong Thủy Đã Vệ Sinh": "Sanitized Miniature Feng Shui Brass Bell",
  "Hộp Quà Ký Ức Tổng Hợp 3 Món Tái Chế": "3-Piece Upcycled Memory Gift Box",
  "Máy ảnh film compact vintage": "Vintage Compact 35mm Film Camera",
  "Hộp nhạc gỗ cũ": "Vintage Wind-Up Wooden Music Box",
  "Khung ảnh gỗ thu hồi": "Reclaimed-Wood Photo Frame",

  // =========================================================================
  // 10. All 30 Hand-Crafted Demo Product Descriptions & 10 Curated Auction Descriptions
  // =========================================================================
  "Áo denim secondhand đã kiểm tra đường may, khóa kéo và làm sạch trước khi đăng bán.":
    "Pre-loved denim jacket inspected across stitching and zippers, freshly cleaned prior to listing.",
  "Sneaker canvas đã qua sử dụng, vệ sinh đế và kiểm tra keo trước khi đăng bán.":
    "Pre-loved canvas sneakers with deep-cleaned soles and verified glue bonding prior to listing.",
  "Sơ mi flannel 2Hand tuyển chọn, giặt sạch và kiểm tra cúc áo.":
    "Curated 2Hand flannel shirt freshly laundered with every button inspected.",
  "Túi may ghép từ denim cũ tuyển chọn, mỗi chiếc có vân vải riêng.":
    "Patchwork bag crafted from salvaged denim; every piece features a one-of-a-kind fade pattern.",
  "Tote canvas từ vải tồn kho, đường may được gia cố tại xưởng.":
    "Deadstock canvas tote bag with workshop-reinforced stress stitching.",
  "Ví gập ghép từ da vụn, lau dưỡng và kiểm tra đường chỉ.":
    "Bifold wallet pieced from workshop leather offcuts, conditioned and stitch-verified.",
  "Mô hình sưu tầm secondhand, vệ sinh từng chi tiết trước khi giao.":
    "Pre-loved collector model carefully cleaned piece by piece before dispatch.",
  "Robot đồ chơi đã qua sử dụng, kiểm tra khớp và phụ kiện.":
    "Pre-loved robot figure with all joints and accessories inspected.",
  "Bộ xếp hình gỗ cũ được kiểm đếm chi tiết và làm sạch.":
    "Pre-loved wooden block set fully piece-counted and sanitized.",
  "Nhẫn bạc tuyển chọn, làm sạch siêu âm và giữ patina tự nhiên.":
    "Curated sterling silver ring ultrasonically cleaned while preserving its natural patina.",
  "Khuyên tai làm từ thủy tinh biển mài nhẵn, ghép thủ công.":
    "Hand-assembled earrings crafted from naturally tumbled sea glass.",
  "Mắt xích xe đạp cũ được làm sạch và hoàn thiện thành vòng tay.":
    "Salvaged bicycle chain links deep-cleaned and finished into a statement bracelet.",
  "Thiết bị cầm tay đã test màn hình, phím và cổng sạc.":
    "Handheld player tested across display, tactile buttons, and charging port.",
  "Máy ảnh film compact đã kiểm tra cò và khoang pin.":
    "Compact 35mm film camera inspected for shutter actuation and clean battery bay.",
  "Tay cầm cổng cổ được test phím và dây kết nối.":
    "Legacy-port retro gamepad tested across all buttons and cable connectivity.",
  "Đồng hồ vintage được kiểm tra vận hành cơ bản trước khi đăng bán.":
    "Vintage wristwatch checked for basic timekeeping prior to listing.",
  "Gọng kính cũ được kiểm tra bản lề và làm sạch.":
    "Vintage eyewear frame ultrasonically cleaned with hinges checked.",
  "Đồng hồ điện tử đời cũ đã thay pin kiểm tra.":
    "Retro digital watch fitted with a fresh battery and function-tested.",
  "Bình gốm secondhand đã vệ sinh, phù hợp trưng bày hoặc cắm hoa khô.":
    "Sanitized pre-loved ceramic vase ideal for shelf display or dried florals.",
  "Đèn bàn làm từ gỗ thu hồi, dây điện đã được kiểm tra.":
    "Reclaimed-wood table lamp with safety-tested electrical wiring.",
  "Khay nhỏ từ gỗ pallet đã chà nhẵn và phủ dầu bảo vệ.":
    "Small tray made from reclaimed pallet wood, sanded smooth and oil-sealed.",
  "Ấn phẩm cũ được tuyển chọn và bảo quản khô thoáng.":
    "Curated vintage print editions stored dry and acid-free.",
  "Đĩa than cũ được kiểm tra tình trạng mặt đĩa và lưu trong bìa bảo vệ.":
    "Pre-owned vinyl record surface-inspected and housed in a protective sleeve.",
  "Máy cassette vintage đã test phát/tua băng cơ bản.":
    "Vintage cassette player tested for core playback and rewind functions.",
  "Phụ kiện may từ vải tái sinh, đã giặt sạch trước khi đăng bán.":
    "Accessory sewn from upcycled fabrics and freshly sanitized before listing.",
  "Ổ nằm ghép từ vải tồn và ruột đệm tái sử dụng đã làm sạch.":
    "Pet bed pieced from deadstock fabric with freshly sanitized reclaimed filling.",
  "Dây dắt tái sử dụng đã kiểm tra mối nối và khóa móc.":
    "Upcycled pet leash verified across every splice and clasp.",
  "Hộp nhạc sưu tầm đã thử cơ cấu lên dây và giai điệu.":
    "Collector wooden music box tested for smooth wind-up movement and clear chime.",
  "Khung ảnh làm từ gỗ thu hồi, chà nhẵn và giữ vân gỗ gốc.":
    "Photo frame crafted from reclaimed timber, sanded smooth to highlight original grain.",

  // 10 Curated Auction Listing Descriptions
  "Nhẫn bạc 925 nguyên khối sưu tầm từ chợ đồ cổ, đã vệ sinh siêu âm và đánh bóng giữ nguyên patina tự nhiên.":
    "Solid 925 sterling silver ring sourced from an antique market, ultrasonically cleaned and polished to preserve natural patina.",
  "Máy game cầm tay Nintendo GBA SP màn hình đèn nền AGS-101, đã thay pin mới và vệ sinh toàn bộ nút bấm.":
    "Nintendo GBA SP handheld featuring the coveted backlit AGS-101 screen, fitted with a fresh battery and fully cleaned buttons.",
  "Body máy ảnh film cơ huyền thoại Pentax K1000 hoạt động thuần cơ, tốc độ màn trập chuẩn và đo sáng còn chạy.":
    "Legendary all-mechanical Pentax K1000 35mm SLR body with accurate shutter speeds and working light meter.",
  "Đồng hồ cơ tự động Seiko 5 cal. 7009 vỏ thép không gỉ, lịch thứ/ngày tiếng Anh-Nhật hoạt động ổn định.":
    "Seiko 5 automatic watch (cal. 7009) in stainless steel with smooth bilingual English-Japanese day/date wheel.",
  "Túi thủ công độc bản 1/1 may ghép từ vải denim Levi's 501 cũ đã giặt hấp, lót vải canvas tái chế bên trong.":
    "One-of-a-kind 1/1 handmade bag pieced from steam-sanitized vintage Levi's 501 denim with a recycled canvas lining.",
  "Combo sưu tầm gồm 1 đĩa than LP nhạc Jazz thập niên 80 bản Nhật và 1 băng cassette thu gốc bảo quản hộp.":
    "Collector pairing featuring an 80s Japanese-pressing Jazz 12-inch LP and a boxed original-recording cassette tape.",
  "Mô hình Bandai Master Grade tỷ lệ 1/100 đã ráp sạch sẽ, kẻ lằn chìm nhẹ và phủ sơn mờ bảo vệ bề mặt.":
    "Cleanly assembled 1/100 Bandai Master Grade kit with subtle panel lining and protective matte topcoat.",
  "Bình gốm Nam Bộ xưa dáng bầu cổ cao, họa tiết hoa cúc vẽ tay mộc mạc dưới lớp men ngọc rạn tự nhiên.":
    "Antique Southern Vietnamese tall-neck ceramic vase with hand-painted chrysanthemum motifs beneath natural crackle celadon glaze.",
  "Áo khoác bomber chất liệu nylon dày dặn thập niên 90, lót chần bông ấm áp và hình thêu lưng sắc nét.":
    "Heavyweight 90s nylon bomber jacket with warm quilted lining and crisp back embroidery.",
  "Kính râm gọng acetate đồi mồi bản cổ điển, bản lề 7 chấu chắc chắn và tròng thủy tinh G-15 dịu mắt.":
    "Classic tortoiseshell acetate Wayfarer sunglasses with sturdy 7-barrel hinges and soothing G-15 mineral glass lenses.",

  // =========================================================================
  // 11. All Defect Disclosures, Condition Notes, Included Items & Provenance
  // =========================================================================
  "Đã kiểm tra, vệ sinh và đóng gói; có thể còn dấu sử dụng rất nhẹ.":
    "Inspected, sanitized, and sealed; may show minimal signs of prior use.",
  "Có dấu sử dụng thông thường, tình trạng thực tế được ghi rõ trong mô tả.":
    "Normal signs of prior wear; exact physical condition detailed in description.",
  "Sản phẩm tái chế từ vật liệu cũ; màu sắc và vân bề mặt có thể khác nhau.":
    "Upcycled from reclaimed materials; color tone and surface grain naturally vary.",
  "Có khuyết điểm đã công khai; phù hợp để sử dụng hoặc phục hồi thêm.":
    "Contains disclosed cosmetic flaws; ready for everyday use or further restoration.",
  "Đã kiểm tra ngoại hình và chức năng; dấu sử dụng được mô tả theo tình trạng thực tế.":
    "Exterior and core functions verified; wear marks transparently documented.",
  "Bìa có dấu thời gian, ruột còn nguyên.": "Cover shows age patina; inner pages remain intact.",
  "Bìa giấy sờn cạnh; mặt đĩa có xước hairline.":
    "Paper sleeve shows edge wear; disc surface has faint hairline marks.",
  "Bề mặt có vân và dấu sử dụng tự nhiên.":
    "Surface features natural leather grain and gentle wear.",
  "Chưa bao gồm film; ngoại hình có dấu sử dụng.":
    "Film roll not included; exterior shows light signs of use.",
  "Có dấu xước nhỏ giữ lại từ vật liệu gốc.":
    "Retains minor character scratches from original salvaged metal.",
  "Có nút gỗ và vân tự nhiên trên bề mặt.": "Features natural wood knots and grain variation.",
  "Có sai khác nhỏ về sắc độ giữa các mảng vải.":
    "Subtle shade differences between deadstock fabric panels.",
  "Dây có vết gập cũ, chức năng đã kiểm tra.":
    "Cable has minor historical creases; all functions verified.",
  "Dây có vết xước nhỏ; sai số tùy tình trạng máy.":
    "Strap shows light scuffs; timekeeping variance reflects vintage movement.",
  "Dây đeo có vết xước; chống nước chưa xác minh.":
    "Band shows light scuffs; water resistance not pressure-tested.",
  "Hộp giấy cũ; đủ chi tiết theo danh sách.":
    "Original paper box shows age; all listed pieces verified complete.",
  "Không dùng cho thú kéo mạnh; xem tải trọng mô tả.":
    "Not intended for heavy pullers; see rated load notes.",
  "Không kèm băng; âm lượng nút vặn hơi lỏng.":
    "Cassette not included; volume dial turns slightly loose.",
  "Không kèm tròng kính theo toa.": "Prescription lenses not included.",
  "Kính mặt trước có một vết xước mảnh.": "Front glass panel has one faint hairline scratch.",
  "Lớp vecni xước nhẹ ở đáy.": "Light varnish scuffing along the base.",
  "Men có vết rạn tự nhiên; không nứt thân.": "Natural glaze crazing; zero structural body cracks.",
  "Màu vải có thể lệch nhẹ so với ảnh.": "Fabric shade may vary slightly from studio photos.",
  "Màu wash không đồng nhất do vật liệu tái sử dụng.":
    "Varied denim wash tones due to reclaimed patchwork fabrics.",
  "Mỗi cặp có sắc độ thủy tinh khác nhau.": "Each pair features unique sea-glass color tints.",
  "Một cúc dự phòng không đi kèm.": "Spare inner button not included.",
  "Phai màu nhẹ ở cổ tay, không rách.": "Light fading along the cuffs; zero tears.",
  "Thiếu hộp gốc; phụ kiện đủ theo mô tả.": "Missing original box; listed accessories complete.",
  "Trầy nhỏ ở lưng, một phụ kiện thay thế tương thích.":
    "Minor scuff on back; includes one compatible replacement accessory.",
  "Vân gỗ và sắc độ không đồng nhất.": "Natural grain and tone variations across reclaimed wood.",
  "Vải ghép có họa tiết ngẫu nhiên.": "Patchwork panels feature one-of-a-kind random patterns.",
  "Vỏ trầy nhẹ; không kèm tai nghe.": "Light shell scuffs; earphones not included.",
  "Xước dăm nhẹ mặt trong.": "Fine hairline scuffs along the inner band.",
  "Đế mòn nhẹ ở gót; không bong keo.": "Light heel-tread wear; zero sole separation.",
  "Bo tay áo xù lông rất nhẹ đúng chất đồ 2Hand; dây kéo kim loại hoạt động mượt.":
    "Minimal rib-cuff pilling typical of vintage wear; metal zipper glides smoothly.",
  "Bìa giấy LP sờn nhẹ ở 4 góc theo thời gian; mặt đĩa không cong vênh, nghe mượt.":
    "LP jacket corners show light age rub; vinyl lies flat and plays cleanly.",
  "Bề mặt vải denim giữ hiệu ứng wash bạc tự nhiên từ quần gốc; khóa kéo đồng trơn tru.":
    "Denim retains authentic vintage wash from source jeans; brass zipper glides smoothly.",
  "Chữ in mặt trong càng kính hơi mờ theo thời gian; tròng kính không xước tầm nhìn.":
    "Inner temple lettering slightly faded with age; lenses clear with zero sightline scratches.",
  "Không còn hộp giấy gốc; khớp vai hơi lỏng nhẹ khi cầm khiên lớn.":
    "No original box; shoulder joint loosens slightly when holding the large shield.",
  "Men rạn chân chim đều toàn thân và có 1 vết mẻ nhỏ 2mm dưới đáy đế, không nứt thân.":
    "Even hairline glaze crazing throughout and one tiny 2mm base-rim fleabite; body uncracked.",
  "Mặt kính mica có vết xước mảnh góc 4 giờ; dây thép zin hơi giãn theo tuổi.":
    "Acrylic crystal has a fine scratch at 4 o'clock; original steel bracelet has light vintage stretch.",
  "Vỏ ngoài trầy nhẹ ở nắp gập; màn hình sáng đẹp không ố vàng hay điểm chết.":
    "Light scuffs on outer clamshell lid; bright backlit display free of yellowing or dead pixels.",
  "Xước dăm mảnh mặt trong lòng nhẫn do thời gian; không móp méo hay nứt gãy.":
    "Fine vintage micro-scuffs inside the band; zero dents or cracks.",
  "Ống kính có vài hạt bụi li ti không ảnh hưởng ảnh; body tróc sơn nhẹ ở gờ dưới.":
    "Few microscopic dust specks inside lens with zero image impact; light brassing along bottom edge.",

  // Included Items & Provenance
  "Sản phẩm chính kèm phụ kiện hiện có; xem mô tả và ảnh thực tế.":
    "Main item plus shown accessories; see description and studio photos.",
  "Sản phẩm chính và phụ kiện hiện có theo ảnh/mô tả.":
    "Main item and existing accessories as pictured/described.",
  "Xem chi tiết bộ sản phẩm trong mô tả.": "See full package contents in description.",
  "1 đĩa LP 12-inch kèm túi chống tĩnh điện mới, 1 băng cassette hộp nhựa":
    "1× 12-inch LP in fresh anti-static sleeve, 1× cased cassette tape",
  "Body Pentax K1000, lens SMC 50mm f/2, dây đeo da cũ, nắp ống kính":
    "Pentax K1000 body, SMC 50mm f/2 lens, vintage leather strap, lens cap",
  "Bình gốm cao 26cm, đệm cói lót đáy": "26cm tall ceramic vase, woven sedge base coaster",
  "Kính râm Wayfarer, bao da vintage, khăn lau sợi nhỏ":
    "Wayfarer sunglasses, vintage leather case, microfiber cloth",
  "Mô hình RX-78-2, khiên, beam rifle, 2 beam saber, đế trưng bày":
    "RX-78-2 figure, shield, beam rifle, 2× beam sabers, display stand",
  "Nhẫn bạc 925 size 18mm, hộp nhung tái chế, phiếu kiểm định hàm lượng bạc":
    "Size 18mm 925 silver ring, recycled velvet box, silver purity test card",
  "Thân máy GBA SP, cáp sạc USB, 1 băng game retro test máy":
    "GBA SP console, USB charging cable, 1× retro test cartridge",
  "Túi patchwork 1/1, dây đeo chéo tháo rời, tag đánh số thủ công":
    "1/1 patchwork bag, detachable crossbody strap, hand-numbered tag",
  "Áo khoác bomber size L, túi vải bảo quản không dệt":
    "Size L bomber jacket, breathable non-woven garment bag",
  "Đồng hồ Seiko 5, hộp đựng du lịch tái chế, phiếu theo dõi sai số 24h":
    "Seiko 5 watch, recycled travel case, 24-hour accuracy log sheet",
  "Hàng 2Hand nước đầu đã giặt hấp ozone khử khuẩn tại đối tác H2H.":
    "First-grade 2Hand piece ozone-steamed and sanitized at an H2H partner lab.",
  "Hàng trưng bày tủ kính của người chơi sưu tầm, không khói thuốc.":
    "From a smoke-free collector's glass display cabinet.",
  "Nguồn hàng tuyển chọn từ cộng đồng H2H ReLoved.":
    "Curated provenance from the H2H ReLoved collector community.",
  "Nhập từ lô đồ điện tử cũ Nhật Bản, bảo dưỡng tại xưởng retro H2H.":
    "Sourced from a Japanese retro electronics lot and serviced at the H2H Retro Lab.",
  "Sưu tầm cá nhân tại quận 1, TP.HCM; đã kiểm tra tuổi bạc 92.5%.":
    "Privately collected in District 1, Ho Chi Minh City; verified 92.5% silver purity.",
  "Sưu tầm từ nhà cổ Bình Dương, đã vệ sinh sạch và khử khuẩn.":
    "Sourced from a heritage home in Binh Duong; thoroughly cleaned and sanitized.",
  "Sưu tầm từ tủ đĩa gia đình, đã vệ sinh mặt đĩa bằng dung dịch chuyên dụng.":
    "From a family vinyl archive; professionally wet-cleaned with archival solution.",
  "Thiết kế và hoàn thiện tại xưởng may tái chế cộng đồng H2H.":
    "Designed and sewn at the H2H Community Upcycling Workshop.",
  "Đã lau dầu bảo dưỡng cơ bản, sai số đo được khoảng +18 giây/ngày.":
    "Freshly oiled and serviced; timed at approximately +18 sec/day.",
  "Đã test cuộn film Kodak ColorPlus 200 gần nhất không lọt sáng.":
    "Recently film-tested with Kodak ColorPlus 200—confirmed zero light leaks.",
  "Đã vệ sinh siêu âm gọng và cân chỉnh bản lề tại tiệm kính lâu năm.":
    "Ultrasonically cleaned and hinge-aligned by a heritage optician.",

  // =========================================================================
  // 12. Split JSX Text Node Fragments (exact trimmed fragments!)
  // =========================================================================
  "phút đọc": "min read",
  "phút": "min",
  "lượt đọc": "reads",
  "sản phẩm": "items",
  "sản phẩm.": "items.",
  "lô": "lots",
  "lô ·": "lots ·",
  "phòng": "rooms",
  "vé": "passes",
  "vé miễn phí": "free passes",
  "hộp": "boxes",
  "Còn": "In stock:",
  "· Còn": "· In stock:",
  "BƯỚC": "STEP",
  "LÔ #": "LOT #",
  "Lô #": "Lot #",
  "PHÒNG": "ROOM",
  "Phòng": "Room",
  "Hồi": "Call",
  "Chu kỳ": "Cycle",
  "s · 3 hồi gõ": "s · 3 hammer calls",
  "Trang": "Page",
  "SL:": "Qty:",
  "Sau GD:": "Balance:",
  "Ví:": "Wallet:",
  "Phân loại:": "Variant:",
  "Tình trạng:": "Condition:",
  "Khuyết điểm khai báo:": "Disclosed defects:",
  "Giá hiện tại": "Current bid",
  "Cọc vào phòng:": "Room deposit:",
  "hoặc dùng vé miễn phí": "or use a Free Pass",
  "· BÀI TIÊU ĐIỂM": "· COVER STORY",
  "· Kéo ngang để chọn phòng": "· Drag horizontally to browse rooms",
  "Free Pass sẵn sàng": "Free Pass ready",
  "Xoay chọn phòng": "Focus Room",
  "Mở phòng": "Enter Room",
  "Mua ngay ·": "Buy Now ·",
  "Hiển thị": "Showing",
  "· Xem giỏ →": "· View Cart →",
  "Bình luận bạn đọc (": "Reader Comments (",
  "Đánh giá (": "Reviews (",
  "Lịch sử đơn hàng (": "Order History (",
  "Sao kê Ví H²H (": "H²H Wallet Statement (",
  "Đang giữ Escrow:": "In Escrow Hold:",
  "· Vai trò:": "· Roles:",
  "· Quyền:": "· Roles:",
  "· khả dụng": "· available",
  "Trả số dư": "Pay Balance",
  "Hoàn cọc": "Refund deposit",
  "về Ví H²H": "to H²H Wallet",
  "Diễn biến gõ búa · Lô #": "Hammer Activity · Lot #",
  "Lần gọi #": "Call #",
  "Chưa có lượt trả giá nào cho Lô #": "No bids placed yet for Lot #",
  ". Mức giá mở màn là": ". Opening bid is",
  "Bạn đang xem trước Lô #": "You are previewing Lot #",
  ") hiện đang nhận trả giá trực tiếp trong phòng.":
    ") is currently open for live bidding in this room.",
  "Quay về Lô #": "Return to Lot #",
  "đang đấu": "(Live)",
  "Đăng nhập để mở cổng vé bằng": "Sign in to unlock entry with a",
  "hoặc cọc": "or a deposit of",
  "(hoàn 100% nếu không thắng lô nào).": "(100% refunded if you don't win any lot).",
  "Bạn có": "You have",
  "— mở phòng ngay với": "— unlock this room now with",
  "0₫ tiền cọc": "0₫ deposit",
  "Cần cọc": "Deposit required:",
  "để mở khóa trả giá (hoàn 100% nếu không thắng). Nạp nhanh demo 200.000₫ vào ví trước để tiếp tục.":
    "to unlock bidding (100% refunded if outbid). Top up 200,000₫ to your wallet first to continue.",
  "Đặt cọc": "Deposit",
  "từ Ví H²H để tham gia tất cả 4 lô trong phòng (hoàn 100% nếu không thắng).":
    "from your H²H Wallet to join all 4 lots in this room (100% refunded if outbid).",
  "Không tìm thấy câu hỏi khớp từ khóa “": "No FAQ matched “",
  "Tài khoản": "Account",
  "chưa được cấp vai trò ADMIN, SHOP_OPERATOR hoặc MODERATOR.":
    "does not have ADMIN, SHOP_OPERATOR, or MODERATOR permissions.",
  "Bản tuyển chọn": "Curated Edition",
  "Bản sưu tầm": "Collector Edition",
  "Lô sưu tầm": "Collector Lot",
  "ảnh kiểm định": "inspection photo",
  "Nhóm phổ biến": "Common Tier",
  "Nhóm tuyển chọn": "Curated Tier",
  "Nhóm hiếm": "Rare Tier",
  "Nhóm sưu tầm": "Collector Tier",
  "● Đang đấu giá": "● Live Auction",
  "● Sắp mở phiên": "● Opening Soon",

  // Operations Console Split JSX Text Node Fragments
  "đơn": "orders",
  "đơn hàng": "orders",
  "đơn sẵn sàng": "orders ready",
  "% tỷ trọng": "% share",
  "% Hạng S & A": "% Grade S & A",
  "Trên kho:": "On hand:",
  "Đang giữ:": "Reserved:",
  "Tổng": "Total",
  "TB": "Avg",
  "Gốc": "Start",
  "Trước": "Previous",
  "Sau": "Next",
  "Trước:": "Before:",
  "Sau:": "After:",
  "Trạng thái:": "Status:",
  "Gửi lúc:": "Submitted:",
  "Phụ kiện:": "Included:",
  "sản phẩm khác": "more items",
  "lượt giá": "bids",
  "Lô nổi bật #": "Featured Lot #",
  "Tạo vận đơn (": "Create Shipment (",
  "Duyệt tin (": "Review Queue (",
  "Nhật ký (": "Audit Log (",
  "Xử lý vận đơn (": "Dispatch Orders (",
  "Mở hàng đợi (": "Open Queue (",
  "chờ duyệt)": "pending)",
  "Nội dung Tạp chí H²H đang xuất bản (": "Published H²H Journal Articles (",
  "Giám sát Nội dung & Tương tác Tạp chí H²H (": "H²H Journal Content & Engagement Monitor (",
  "bài)": "articles)",
  "5 Phòng Đấu giá C2C (": "5 C2C Auction Rooms (",
  "phòng)": "rooms)",
  "Danh sách Lô hàng Đấu giá (": "Auction Lots Directory (",
  "Danh bạ Tài khoản & Phân quyền RBAC (": "Account & RBAC Permissions Directory (",
  "Nhật ký Kiểm toán Bất biến (": "Immutable Audit Trail (",
  "bản ghi)": "entries)",
  "Thẻ Tồn kho SKU Blindbox (": "Blindbox SKU Stock Cards (",
  "mã đang quản lý)": "managed SKUs)",
  "Thuế NĐ 117/2025 (1,5% C2C):": "Decree 117/2025 Tax (1.5% C2C):",
  "độc giả đăng ký bản tin · Điểm Cond trung bình toàn sàn":
    "newsletter subscribers · Platform avg Cond score",
  "Đã điền sẵn thông tin vai trò": "Pre-filled credentials for role",
  ". Nhấn Đăng nhập cổng vận hành để truy cập.":
    ". Click Sign In to Operations Portal to continue.",
  ") hiện chỉ có vai trò người dùng phổ thông và chưa được cấp quyền ADMIN, SHOP_OPERATOR hoặc MODERATOR.":
    ") currently holds a standard member role and has not been granted ADMIN, SHOP_OPERATOR, or MODERATOR permissions.",
  "SP": "items",
  "SP mở bán": "active items",
  "đơn ·": "orders ·",
  "tài khoản ·": "accounts ·",
  "nhân sự": "staff",
  "bản ghi kiểm toán": "audit entries",
  "Sẵn sàng giao:": "Ready to ship:",
  "Tồn khả dụng:": "Available stock:",
  "Cond TB:": "Avg Cond:",
  "Đánh giá:": "Rating:",
  "Hồ sơ C2C chờ thẩm định ưu tiên (": "Priority C2C Review Queue (",
  "tin)": "listings)",
};

// Pre-computed lowercase index for instant case-insensitive & ALL-CAPS lookups
const LOWER_EXACT_MAP: Record<string, string> = {};
for (const [vi, en] of Object.entries(EXACT_MAP)) {
  const lowerKey = vi.toLowerCase();
  if (!(lowerKey in LOWER_EXACT_MAP)) {
    LOWER_EXACT_MAP[lowerKey] = en;
  }
}

// Quick test to skip pure ASCII English/numeric strings that are not in EXACT_MAP
const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

function isAllCaps(text: string): boolean {
  const letters = text.replace(/[^A-Za-zÀ-ỹĐđ]/g, "");
  return letters.length >= 2 && letters === letters.toUpperCase();
}

const REGEX_RULES: Array<[RegExp, (...args: string[]) => string]> = [
  // Generated Marketplace product description template
  [
    /^(.+?)\s+thuộc nhóm\s+(.+?)\.\s+Tình trạng:\s+(.+?)\s+Sản phẩm đã được kiểm tra trước khi đăng bán và có chính sách đổi trả theo H2H\.$/,
    (_m, title, cat, cond) =>
      `${translateViToEn(title)} in ${translateViToEn(cat)}. Condition: ${translateViToEn(cond)} Inspected before listing and covered by H2H return policy.`,
  ],
  // Generated Auction lot description template
  [
    /^(.+?)\s+thuộc nhóm\s+(.+?)\.\s+Lô đấu giá đồ cũ\/tái chế đã được kiểm tra tình trạng và công khai khuyết điểm\.$/,
    (_m, title, cat) =>
      `${translateViToEn(title)} in ${translateViToEn(cat)}. Pre-loved/upcycled auction lot inspected for condition with upfront flaw disclosure.`,
  ],
  // Auction room titles ("Phòng đấu giá 01 · Đồ sưu tầm tuyển chọn")
  [
    /^Phòng đấu giá\s+(?:demo\s+)?(\d+)\s*·\s*(.+)$/i,
    (_m, num, sub) => `Auction Room ${num} · ${translateViToEn(sub)}`,
  ],
  [
    /^Phòng đấu giá\s+(?:demo\s+)?(\d+)$/i,
    (_m, num) => `Auction Room ${num}`,
  ],
  // Wallet ledger dynamic descriptions
  [
    /^Cọc vào phòng đấu giá\s+(.+)$/i,
    (_m, roomTitle) => `Room entry deposit: ${translateViToEn(roomTitle)}`,
  ],
  [
    /^Hoàn cọc phòng đấu giá\s+(.+)$/i,
    (_m, roomTitle) => `Room deposit refund: ${translateViToEn(roomTitle)}`,
  ],
  [
    /^Cọc sản phẩm thắng lô\s+(\d+)\s*·\s*(.+)$/i,
    (_m, pos, roomTitle) => `Winning deposit Lot #${pos} · ${translateViToEn(roomTitle)}`,
  ],
  [
    /^Thanh toán số dư đấu giá\s+(.+)$/i,
    (_m, orderNo) => `Auction balance payment ${orderNo}`,
  ],
  [
    /^Thanh toán đơn Blindbox\s+(.+)$/i,
    (_m, orderNo) => `Blindbox order payment ${orderNo}`,
  ],
  [
    /^Thanh toán đơn đồ cũ\s+(.+)$/i,
    (_m, orderNo) => `Marketplace order payment ${orderNo}`,
  ],

  // Image alt texts ("Title — ảnh 1", "Title · ảnh 1", "Title · ảnh kiểm định")
  [
    /^(.+?)\s*—\s*ảnh\s+(\d+)$/i,
    (_m, title, idx) => `${translateViToEn(title)} — photo ${idx}`,
  ],
  [
    /^(.+?)\s*·\s*ảnh\s+(\d+)$/i,
    (_m, title, idx) => `${translateViToEn(title)} · photo ${idx}`,
  ],
  [
    /^(.+?)\s*·\s*ảnh kiểm định$/i,
    (_m, title) => `${translateViToEn(title)} · inspection photo`,
  ],
  // AuctionRingCarousel3D image alt ("Gốm & Di sản — Phòng đấu giá 01 · ...")
  [
    /^(.+?)\s*—\s*(Phòng đấu giá.+)$/i,
    (_m, theme, roomTitle) => `${translateViToEn(theme)} — ${translateViToEn(roomTitle)}`,
  ],
  // CollectorCard3D image alt
  [
    /^Thẻ sưu tầm linh vật HypeFox hạng\s+(.+?):\s*(.+)$/i,
    (_m, tier, name) => `HypeFox ${tier} Collector Card: ${translateViToEn(name)}`,
  ],
  // Blindbox3DStage interactive canvas aria-label
  [
    /^Mô hình 3D tương tác hộp\s+(.+?)\.\s*Kéo chuột hoặc dùng phím mũi tên để xoay 360 độ, nhấn Space để mở hoặc đóng nắp hộp, nhấn R để đặt lại góc nhìn\.$/i,
    (_m, title) =>
      `Interactive 3D model of ${translateViToEn(title)}. Drag or use arrow keys to rotate 360°, press Space to open or close the lid, and press R to reset view.`,
  ],

  // Marketplace & Cart dynamic aria-labels, toasts, and announcements
  [
    /^(.+?)\s*\((\d+)\s+sản phẩm\)$/i,
    (_m, cat, count) => `${translateViToEn(cat)} (${count} items)`,
  ],
  [
    /^Mở giỏ hàng,\s*hiện có\s+(\d+)\s+sản phẩm$/i,
    (_m, n) => `Open cart, ${n} item${n === "1" ? "" : "s"} in cart`,
  ],
  [
    /^Giảm số lượng\s+(.+)$/i,
    (_m, title) => `Decrease quantity of ${translateViToEn(title)}`,
  ],
  [
    /^Tăng số lượng\s+(.+)$/i,
    (_m, title) => `Increase quantity of ${translateViToEn(title)}`,
  ],
  [
    /^Xóa\s+(.+?)\s+khỏi giỏ hàng$/i,
    (_m, title) => `Remove ${translateViToEn(title)} from cart`,
  ],
  [
    /^Xem chi tiết\s+(.+)$/i,
    (_m, title) => `View details for ${translateViToEn(title)}`,
  ],
  [
    /^Thêm nhanh\s+(.+?)\s+vào giỏ hàng$/i,
    (_m, title) => `Add ${translateViToEn(title)} to cart`,
  ],
  [
    /^Ảnh phóng to\s+(.+)$/i,
    (_m, title) => `Zoomed photo of ${translateViToEn(title)}`,
  ],
  [
    /^Xem ảnh\s+(\d+)$/i,
    (_m, n) => `View photo ${n}`,
  ],
  [
    /^Chọn đơn sẵn sàng\s*\((\d+)\)$/i,
    (_m, n) => `Select ready order (${n})`,
  ],
  [
    /^Chọn\s+(.+)$/i,
    (_m, title) => `Select ${translateViToEn(title)}`,
  ],
  [
    /^Đã thêm\s+“(.+?)”\s+vào giỏ hàng\.$/i,
    (_m, title) => `Added “${translateViToEn(title)}” to cart.`,
  ],
  [
    /^Đã thêm\s+(.+?)\s+\((.+?)\)\s+vào giỏ hàng\.$/i,
    (_m, title, variant) =>
      `Added ${translateViToEn(title)} (${translateViToEn(variant)}) to cart.`,
  ],
  [
    /^Đã thêm\s+(.+?)\.\s+Giỏ hàng hiện có\s+(\d+)\s+sản phẩm\.$/i,
    (_m, title, count) => `Added ${translateViToEn(title)}. Cart now has ${count} items.`,
  ],
  [
    /^Giỏ hàng hiện có\s+(\d+)\s+sản phẩm\.$/i,
    (_m, count) => `Cart now has ${count} items.`,
  ],
  [
    /^Đã xóa sản phẩm\.\s+Giỏ hàng còn\s+(\d+)\s+sản phẩm\.$/i,
    (_m, count) => `Item removed. Cart now has ${count} items.`,
  ],

  // Marketplace filter result fragments ("trong nhóm “...”", "cho từ khóa “...”")
  [
    /^trong nhóm\s+“(.+?)”\.?$/i,
    (_m, cat) => `in “${translateViToEn(cat)}”`,
  ],
  [
    /^cho từ khóa\s+“(.+?)”\.?$/i,
    (_m, q) => `for “${q}”`,
  ],

  // Blindbox & Auction dynamic strings
  [/^Giá trị\s+(.+)$/i, (_m, val) => `Value ${val}`],
  [/^(\d+)\s+ảnh mẫu$/i, (_m, n) => `${n} sample photos`],
  [/^Ảnh mẫu\s+#(\d+)$/i, (_m, n) => `Sample Photo #${n}`],
  [/^(\d+)\s+ảnh$/i, (_m, n) => `${n} photos`],
  [/^Còn\s+(\d+)\s+món sẵn kho$/i, (_m, n) => `${n} in stock`],
  [/^Còn\s+(\d+)\s+hộp$/i, (_m, n) => `${n} boxes left`],
  [/^Còn\s+(\d+)$/i, (_m, n) => `${n} left`],
  [/^(\d+)\s+sao$/i, (_m, n) => `${n} star${n === "1" ? "" : "s"}`],
  [/^BƯỚC\s+(\d+)\s*\/\s*(\d+)$/i, (_m, a, b) => `STEP ${a} / ${b}`],
  [/^BƯỚC\s+(\d+)$/i, (_m, n) => `STEP ${n}`],
  [/^Bước\s+(\d+)$/i, (_m, n) => `Step ${n}`],
  [/^(\d+)\s+sản phẩm$/i, (_m, n) => `${n} items`],
  [/^(\d+)\s+phòng$/i, (_m, n) => `${n} rooms`],
  [/^(\d+)\s+lô$/i, (_m, n) => `${n} lots`],
  [/^(\d+)\s+lô tuần tự\s*·\s*(.+)$/i, (_m, n, rest) => `${n} sequential lots · ${translateViToEn(rest)}`],
  [/^Mở phòng\s+(\d+)$/i, (_m, n) => `Enter Room ${n}`],
  [/^Xoay chọn phòng\s+(\d+)$/i, (_m, n) => `Focus Room ${n}`],
  [/^PHÒNG\s+(\d+)$/, (_m, n) => `ROOM ${n}`],
  [/^Phòng\s+(\d+)$/i, (_m, n) => `Room ${n}`],
  [/^Lô\s+#(\d+)$/i, (_m, n) => `Lot #${n}`],
  [/^BỤC TRƯNG BÀY LÔ\s+#(\d+)$/i, (_m, n) => `SHOWCASE LOT #${n}`],
  [/^Quay về Lô\s+#(\d+)\s+đang đấu$/i, (_m, n) => `Return to Live Lot #${n}`],
  [/^(\d+)\s+phút đọc$/i, (_m, n) => `${n} min read`],
  [/^(\d+)\s+PHÚT ĐỌC$/, (_m, n) => `${n} MIN READ`],
  [/^(\d+)\s+phút$/i, (_m, n) => `${n} min`],
  [/^(\d+)\s+lượt đọc$/i, (_m, n) => `${n} reads`],
  [/^Bình luận\s*\((\d+)\)$/i, (_m, n) => `Comments (${n})`],
  [/^Bình luận bạn đọc\s*\((\d+)\)$/i, (_m, n) => `Reader Comments (${n})`],
  [/^Đánh giá\s*\((\d+)\)$/i, (_m, n) => `Reviews (${n})`],
  [/^(\d+)\s+vé miễn phí$/i, (_m, n) => `${n} free passes`],
  [/^(\d+)\s+vé$/i, (_m, n) => `${n} pass${n === "1" ? "" : "es"}`],
  [/^Giá hiện tại\s+(.+)$/i, (_m, val) => `Current bid ${val}`],
  [/^Phân loại:\s*(.+)$/i, (_m, val) => `Variant: ${translateViToEn(val)}`],
  [/^Trang\s+(\d+)\s*\/\s*(\d+)$/i, (_m, a, b) => `Page ${a} / ${b}`],
  [
    /^Hiển thị\s+(\d+)\s*–\s*(\d+)\s*\/\s*(\d+)\s+sản phẩm$/i,
    (_m, a, b, c) => `Showing ${a}–${b} of ${c} items`,
  ],
  [/^\+(\d+)\s+bước\s*\((.+)\)$/i, (_m, n, val) => `+${n} step (${val})`],
  [/^\+(\d+)\s+bước$/i, (_m, n) => `+${n} step${n === "1" ? "" : "s"}`],
  [/^Đang giữ Escrow:\s*(.*)$/i, (_m, val) => `In Escrow Hold: ${val}`],
  [
    /^Chu kỳ phòng\s+(\d+s)\s*·\s*(\d+)\s+hồi gõ búa$/i,
    (_m, sec, calls) => `Cycle ${sec} · ${calls} hammer calls`,
  ],
  [
    /^© 2026 Hype2Hand · Đống Đa, Hà Nội · Liên hệ hỗ trợ:\s*(.*)$/i,
    (_m, email) =>
      email
        ? `© 2026 Hype2Hand · Dong Da, Hanoi · Support contact: ${email}`
        : "© 2026 Hype2Hand · Dong Da, Hanoi · Support contact:",
  ],
  [
    /^Liên hệ hỗ trợ:\s*(.*)$/i,
    (_m, email) => (email ? `Support contact: ${email}` : "Support contact:"),
  ],
  [/^Độ hoàn thiện:\s*(.+)$/i, (_m, val) => `Integrity: ${val}`],
  [/^Đăng ký nhận bài mới\s*·\s*(\d+)$/i, (_m, n) => `Subscribe to new stories · ${n}`],
  [/^Chào mừng trở lại,\s*(.+)$/i, (_m, name) => `Welcome back, ${translateViToEn(name)}`],

  // Dynamic notices, errors & status messages (Account, Auctions, Checkout, Admin, API)
  [
    /^Đã giữ cọc\s+(.+?)\s+—\s+hoàn 100% nếu bạn không thắng lô nào\.$/i,
    (_m, amt) => `Held deposit ${amt} — 100% refunded if you don't win any lot.`,
  ],
  [
    /^Đã ghi nhận mức trả giá\s+(.+?)\s+cho Lô\s+#(\d+)\.$/i,
    (_m, amt, pos) => `Bid of ${amt} recorded for Lot #${pos}.`,
  ],
  [
    /^Đã hoàn\s+(.+?)\s+về Ví H²H\.$/i,
    (_m, amt) => `Refunded ${amt} back to H²H Wallet.`,
  ],
  [
    /^Đặt cọc\s+(.+?)\s*·\s*Mở khóa phòng$/i,
    (_m, amt) => `Deposit ${amt} · Unlock Room`,
  ],
  [
    /^Bạn có thể xem trước cả 4 lô ở thanh phía trên\. Bộ nút trả giá sẽ tự động kích hoạt ngay khi Lô #(\d+) mở búa\.$/i,
    (_m, pos) =>
      `You can preview all 4 lots on the rail above. Bidding controls activate automatically as soon as Lot #${pos} opens.`,
  ],
  [
    /^Đã nạp thử nghiệm\s+(.+?)\s+vào Ví H²H\.$/i,
    (_m, amt) => `Added ${amt} demo funds to your H²H Wallet.`,
  ],
  [
    /^Đã tạo lệnh rút\s+(.+?)\s+\(phí 0₫\)\.$/i,
    (_m, amt) => `Withdrawal request created for ${amt} (0₫ fee).`,
  ],
  [
    /^Đã thanh toán số dư đấu giá\s+(.+?)\s+bằng Ví H²H\.$/i,
    (_m, orderNo) => `Paid auction balance for ${orderNo} via H²H Wallet.`,
  ],
  [
    /^Số dư khả dụng:\s*(.+?)\s+\(đủ thanh toán ngay\)$/i,
    (_m, amt) => `Available balance: ${amt} (sufficient for instant payment)`,
  ],
  [
    /^Số dư khả dụng:\s*(.+?)\s+\(chưa đủ — có thể nạp tại Tài khoản hoặc chọn COD \/ VietQR\)$/i,
    (_m, amt) => `Available balance: ${amt} (insufficient — top up on Account or choose COD / VietQR)`,
  ],
  [
    /^Số dư khả dụng:\s*(.+)$/i,
    (_m, amt) => `Available balance: ${amt}`,
  ],
  [
    /^Số dư Ví H²H\s+\((.+?)\)\s+chưa đủ cho tổng đơn\s+(.+?)\.\s+Hãy nạp thêm ở trang Tài khoản hoặc chọn COD \/ VietQR\.$/i,
    (_m, bal, total) =>
      `H²H Wallet balance (${bal}) is below order total ${total}. Top up on the Account page or choose COD / VietQR.`,
  ],
  [
    /^Giá bid tối thiểu tiếp theo là\s+(.+?)\.$/i,
    (_m, amt) => `Next minimum bid is ${amt}.`,
  ],
  [
    /^Yêu cầu thất bại\s+\((\d+)\)$/i,
    (_m, code) => `Request failed (${code})`,
  ],
  [
    /^Đã tạo vận đơn\s+(.+?)\s+\((.+?)\)\s+thành công\.$/i,
    (_m, trk, carrier) => `Created shipment ${trk} (${carrier}) successfully.`,
  ],
  [
    /^Đã tạo vận đơn\s+(.+?)\s+\((.+?)\)\.$/i,
    (_m, trk, st) => `Created shipment ${trk} (${st}).`,
  ],
  [
    /^Tạo vận đơn\s+(.+?)\s+qua\s+(.+?)\s+cho đơn\s+(.+)$/i,
    (_m, trk, carrier, orderNo) => `Created shipment ${trk} via ${carrier} for order ${orderNo}`,
  ],
  [
    /^Đã rà soát và giải phóng\s+(\d+)\s+giữ chỗ quá hạn thành công\.$/i,
    (_m, n) => `Scanned and released ${n} expired reservation${n === "1" ? "" : "s"} successfully.`,
  ],
  [
    /^Giải phóng giữ chỗ hết hạn:\s*(\d+)\s+sản phẩm được hoàn về kho$/i,
    (_m, n) => `Expired reservation sweep: ${n} unit${n === "1" ? "" : "s"} returned to stock`,
  ],
  [
    /^Đã cập nhật tồn kho:\s*trên kho\s+(\d+),\s*khả dụng\s+(\d+)\.$/i,
    (_m, onHand, avail) => `Stock updated: ${onHand} on hand, ${avail} available.`,
  ],

  // Operations Console Dynamic KPIs, Charts, Stock Controls & Audit Templates
  [
    /^(\d+)\s+Admin\s*·\s*(\d+)\s+Kho\s*·\s*(\d+)\s+Duyệt$/i,
    (_m, a, s, m) => `${a} Admin · ${s} Ops · ${m} Mod`,
  ],
  [/^(\d+)\s+đơn hàng$/i, (_m, n) => `${n} order${n === "1" ? "" : "s"}`],
  [/^(\d+)\s+đơn chờ giao$/i, (_m, n) => `${n} ready to ship`],
  [/^(\d+)\s+đơn Sàn cũ$/i, (_m, n) => `${n} Marketplace orders`],
  [/^(\d+)\s+đơn chốt$/i, (_m, n) => `${n} closed orders`],
  [/^(\d+)\s*\/\s*(\d+)\s+đơn$/i, (_m, a, b) => `${a}/${b} orders`],
  [/^(\d+)\s+đơn$/i, (_m, n) => `${n} order${n === "1" ? "" : "s"}`],
  [/^(\d+)\s+Sàn cũ$/i, (_m, n) => `${n} Marketplace`],
  [/^(\d+)\s+đã duyệt$/i, (_m, n) => `${n} approved`],
  [/^(\d+)\s+từ chối$/i, (_m, n) => `${n} rejected`],
  [/^(\d+)\s+đang bán$/i, (_m, n) => `${n} active`],
  [/^(\d+)\s+đang hiển thị$/i, (_m, n) => `${n} live`],
  [/^(\d+)\s+chờ người bán bổ sung$/i, (_m, n) => `${n} awaiting seller updates`],
  [/^(\d+)\s+SKU sắp hết$/i, (_m, n) => `${n} low-stock SKU${n === "1" ? "" : "s"}`],
  [/^(\d+)\s+SKU cần nhập$/i, (_m, n) => `${n} SKU${n === "1" ? "" : "s"} to restock`],
  [/^Giữ chỗ\s+(\d+)$/i, (_m, n) => `Reserved ${n}`],
  [/^Đang giữ chỗ:\s*(\d+)$/i, (_m, n) => `Reserved: ${n}`],
  [/^Trên kho\s+(\d+)$/i, (_m, n) => `On hand ${n}`],
  [/^Giữ\s+(\d+)$/i, (_m, n) => `Reserved ${n}`],
  [/^(\d+)\s*\/\s*(\d+)\s+mở$/i, (_m, a, b) => `${a}/${b} live`],
  [/^(\d+)\s+lô hoạt động$/i, (_m, n) => `${n} active lots`],
  [/^(\d+)\s+lượt trả giá ghi nhận$/i, (_m, n) => `${n} verified bids recorded`],
  [/^(\d+)\s+nhật ký$/i, (_m, n) => `${n} audit logs`],
  [
    /^Đánh giá TB\s+([0-9.]+)\s*★\s*\((\d+)\)$/i,
    (_m, rating, count) => `Avg rating ${rating}★ (${count})`,
  ],
  [/^(\d+)\s+đánh giá$/i, (_m, n) => `${n} reviews`],
  [/^(\d+)\s+bài viết$/i, (_m, n) => `${n} articles`],
  [/^(\d+)\s+thích$/i, (_m, n) => `${n} likes`],
  [/^(\d+)\s+thảo luận$/i, (_m, n) => `${n} comments`],
  [/^(\d+)\s+lượt xem$/i, (_m, n) => `${n} views`],
  [/^(\d+)\s+theo dõi$/i, (_m, n) => `${n} subscribers`],
  [/^Tất cả\s+(\d+)\s+phòng đấu giá$/i, (_m, n) => `All ${n} auction rooms`],
  [/^(\d+)\s+đã lên lịch$/i, (_m, n) => `${n} scheduled`],
  [/^(\d+)\s+đã chốt$/i, (_m, n) => `${n} sold`],
  [/^(\d+)\s+người tham gia$/i, (_m, n) => `${n} participants`],
  [/^(\d+)\s+thành viên phổ thông$/i, (_m, n) => `${n} standard members`],
  [/^Danh bạ RBAC\s*\((\d+)\)$/i, (_m, n) => `RBAC Directory (${n})`],
  [/^Nhật ký Kiểm toán\s*\((\d+)\)$/i, (_m, n) => `Audit Log (${n})`],
  [/^Giảm\s+(\d+)\s+hộp\s+(.+)$/i, (_m, n, code) => `Decrease ${code} by ${n}`],
  [/^Thêm\s+(\d+)\s+hộp\s+(.+)$/i, (_m, n, code) => `Restock ${code} by +${n}`],
  [/^Đặt tồn\s*\(hiện\s+(\d+)\)$/i, (_m, n) => `Set stock (now ${n})`],
  [/^Đặt tồn kho chính xác cho\s+(.+)$/i, (_m, code) => `Set exact stock count for ${code}`],
  [
    /^Nhập nhanh\s*\+(\d+)\s+hộp\s*\((.+?)\)$/i,
    (_m, n, code) => `Restock +${n} ${n === "1" ? "box" : "boxes"} (${code})`,
  ],
  [
    /^Xuất kiểm kê\s*(-?\d+)\s+hộp\s*\((.+?)\)$/i,
    (_m, n, code) =>
      `Audit stock deduction ${n} ${Math.abs(Number(n)) === 1 ? "box" : "boxes"} (${code})`,
  ],
  [
    /^Đặt tồn chính xác\s+(\d+)\s+hộp sau kiểm kê\s*\((.+?)\)$/i,
    (_m, n, code) =>
      `Set audited stock count to ${n} ${n === "1" ? "box" : "boxes"} (${code})`,
  ],
  [
    /^(.+?)\s*\((Size .+?)\)$/i,
    (_m, title, size) => `${translateViToEn(title)} (${size})`,
  ],
  [
    /^(.+?):\s*([0-9.,]+₫)\s*·\s*(\d+)\s+(items|sản phẩm)$/i,
    (_m, cat, price, n) => `${translateViToEn(cat)}: ${price} · ${n} items`,
  ],
  [
    /^(.+?):\s*(\d+)\s+(items|sản phẩm)$/i,
    (_m, label, n) => `${translateViToEn(label)}: ${n} items`,
  ],
  [
    /^(.+?):\s*(\d+)\s+(available|khả dụng)$/i,
    (_m, label, n) => `${translateViToEn(label)}: ${n} available`,
  ],
  [/^(\d+)\s+tin chờ duyệt$/i, (_m, n) => `${n} pending review`],
  [/^(\d+)\s+bản ghi kiểm toán$/i, (_m, n) => `${n} audit entries`],
  [/^(\d+)\s+bản ghi$/i, (_m, n) => `${n} entries`],
  [/^(\d+)\s+SP$/i, (_m, n) => `${n} items`],
  [/^(\d+)\s+hộp$/i, (_m, n) => `${n} ${n === "1" ? "box" : "boxes"}`],
  [
    /^(\d+)\s+đơn\s*·\s*(\d+)\s+SP mở bán$/i,
    (_m, a, b) => `${a} orders · ${b} active items`,
  ],
  [
    /^(\d+)\s+tài khoản\s*·\s*(\d+)\s+nhân sự$/i,
    (_m, a, b) => `${a} accounts · ${b} staff`,
  ],
  [
    /^Hồ sơ C2C chờ thẩm định ưu tiên\s*\((\d+)\s+tin\)$/i,
    (_m, n) => `Priority C2C Review Queue (${n} listings)`,
  ],
  [
    /^(.+?):\s*(\d+)$/i,
    (_m, label, n) => `${translateViToEn(label)}: ${n}`,
  ],
  [
    /^\(([^()]+)\)$/,
    (_m, inner) => `(${translateViToEn(inner)})`,
  ],
  [
    /^—\s*(.+)$/,
    (_m, inner) => `— ${translateViToEn(inner)}`,
  ],
];

// Unicode-safe fallback phrase replacements (NEVER uses ASCII \b around accented letters)
const INLINE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/Kéo ngang để chọn phòng/g, "Drag horizontally to browse rooms"],
  [/hoặc dùng vé miễn phí/g, "or use a Free Pass"],
  [/Cọc vào phòng:/g, "Room deposit:"],
  [/để được miễn phí vận chuyển \(phí chuẩn 30\.000₫\)\./g, "more for free shipping (standard 30,000₫)."],
  [/BÀI TIÊU ĐIỂM/g, "COVER STORY"],
  [/ẤN PHẨM CHUYÊN SÂU/g, "IN-DEPTH ISSUES"],
  [/HÀ NỘI/g, "HANOI"],
  [/Đống Đa, Hà Nội/g, "Dong Da, Hanoi"],
  [/Liên hệ hỗ trợ:/g, "Support contact:"],
  [/Vai trò:/g, "Roles:"],
  [/Quyền:/g, "Roles:"],
  [/Người ký gửi:/g, "Consigned by:"],
  [/Người mua:/g, "Buyer:"],
  [/Người bán:/g, "Seller:"],
  [/Quyền lợi người mua/g, "Buyer Protection"],
  [/Bảo vệ người bán/g, "Seller Protection"],
  [/Trách nhiệm người bán/g, "Seller Guarantee"],
  [/BÊN XỬ LÝ/g, "HANDLED BY"],
  [/Hệ thống Hype2Hand/g, "Hype2Hand System"],
  [/Tài khoản bảo chứng Escrow/g, "Escrow Vault Account"],
  [/Phản hồi tối đa/g, "Max response"],
  [/NĐ 117\/2025/g, "Decree 117/2025"],
  [/Luật 91\/2025/g, "Law 91/2025"],
  [/LUẬT 91\/2025/g, "LAW 91/2025"],
];

export function translateViToEn(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  // Preserve leading/trailing whitespace around inline text nodes
  const lead = raw.match(/^\s*/)?.[0] ?? "";
  const trail = raw.match(/\s*$/)?.[0] ?? "";

  // 1. O(1) exact dictionary match
  const exact = EXACT_MAP[trimmed];
  if (exact !== undefined) return `${lead}${exact}${trail}`;

  // Fast exit for pure ASCII strings without Vietnamese diacritics (numbers, codes, English)
  if (!VI_DIACRITIC_RE.test(trimmed)) {
    const spMatch = trimmed.match(/^(\d+)\s+SP$/);
    if (spMatch) {
      return `${lead}${spMatch[1]} items${trail}`;
    }
    return raw;
  }

  // 2. O(1) case-insensitive & ALL-CAPS match (handles .toUpperCase() labels cleanly)
  const lowerHit = LOWER_EXACT_MAP[trimmed.toLowerCase()];
  if (lowerHit !== undefined) {
    const cased = isAllCaps(trimmed) ? lowerHit.toUpperCase() : lowerHit;
    return `${lead}${cased}${trail}`;
  }

  // 3. Structured pattern & template rules
  for (const [pattern, replacer] of REGEX_RULES) {
    if (pattern.test(trimmed)) {
      const result = trimmed.replace(pattern, replacer);
      if (result !== trimmed) {
        return `${lead}${result}${trail}`;
      }
    }
  }

  // 4. Dot-separated compound segments (e.g. "Gốm & Di sản · Kéo ngang để chọn phòng", "Title · Bản tuyển chọn")
  if (trimmed.includes(" · ")) {
    const parts = trimmed.split(" · ");
    let changed = false;
    const translated = parts.map((part) => {
      const next = translateViToEn(part);
      if (next !== part) changed = true;
      return next;
    });
    if (changed) {
      return `${lead}${translated.join(" · ")}${trail}`;
    }
  }

  // 5. Fallback inline phrase replacements
  let updated = trimmed;
  for (const [re, rep] of INLINE_REPLACEMENTS) {
    updated = updated.replace(re, rep);
  }
  if (updated !== trimmed) {
    return `${lead}${updated}${trail}`;
  }

  return raw;
}
