/**
 * Comprehensive Vietnamese -> English translation dictionary & pattern matcher
 * for seamless full-site VI / EN bilingual switching across static UI and API labels.
 */

const EXACT_MAP: Record<string, string> = {
  // Navigation, Brand & Chrome
  "Đồ cũ kiểm định & đấu giá": "Verified Thrift & Auctions",
  "Trang chủ": "Home",
  "Blindbox": "Blindbox",
  "Đấu giá": "Auctions",
  "Sàn đồ cũ": "Marketplace",
  "Đồ cũ": "Thrift",
  "Tạp chí": "Journal",
  "An toàn & Chính sách": "Trust & Safety",
  "Đăng nhập": "Sign In",
  "Đăng xuất": "Sign Out",
  "Tìm kiếm": "Search",
  "Tài khoản H²H": "H²H Account",
  "Ví & Đơn hàng": "Wallet & Orders",
  "Bảng quản trị": "Admin Console",
  "Đăng nhập tài khoản": "Sign in to account",
  "Chuyển đến nội dung chính": "Skip to main content",
  "Giỏ hàng của bạn": "Your Cart",
  "Giỏ hàng đang trống": "Your cart is empty",
  "Chọn hộp Blindbox kiểm định hoặc một món đồ cũ độc bản để bắt đầu.":
    "Pick a verified Blindbox or a one-of-a-kind secondhand find to begin.",
  "Khám phá Blindbox": "Explore Blindbox",
  "Xem sàn đồ cũ": "Browse Marketplace",
  "Đơn hàng đã đủ điều kiện miễn phí vận chuyển (trên 500.000₫).":
    "Your order qualifies for free shipping (over 500,000₫).",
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
  "Tuân thủ Nghị định 117/2025/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15.":
    "Compliant with Decree 117/2025/ND-CP and Personal Data Protection Law 91/2025/QH15.",
  "Tìm áo khoác vintage, máy ảnh film, đồ sưu tầm…":
    "Search vintage jackets, film cameras, collectibles…",

  // Home Hero & Sections
  "Sàn đồ cũ kiểm định cho người trẻ tại Việt Nam":
    "Verified secondhand marketplace for collectors in Vietnam",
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

  // Blindbox & 3D Stage & Collector Card
  "Blindbox đồ cũ công khai tỷ lệ": "Verified Blindboxes with Disclosed Odds",
  "Mỗi hộp chứa sản phẩm đã vệ sinh, chấm điểm Cond và cam kết giá trị tham khảo tối thiểu 110% giá bán kèm 01 vé vào phòng đấu giá miễn phí.":
    "Each box holds a sanitized, Cond-graded item guaranteed at 110%+ reference value plus 01 free auction room pass.",
  "Mở hộp 3D này": "Open 3D Box",
  "Xem chi tiết": "View Details",
  "Mở hộp xem thẻ": "Unbox & Reveal Card",
  "Đóng niêm phong": "Reseal Box",
  "Đóng": "Close",
  "Ảnh tĩnh": "Static Photo",
  "Mô hình 3D": "3D Model",
  "Dấu niêm phong H²H": "H²H Tamper Seal",
  "Huy hiệu niêm phong kim loại chống mở 1 lần, gắn liền hồ sơ kiểm định 12 bước.":
    "Single-use metallic tamper seal linked directly to the 12-step inspection passport.",
  "Hộp Kraft tái chế": "Recycled Kraft Box",
  "Bìa kraft dệt mịn tái chế 100%, không màng co nhựa, bảo vệ chống sốc khi vận chuyển.":
    "100% recycled woven kraft carton, zero plastic shrink-wrap, shock-safe shipping.",
  "Thẻ HypeFox + Free Pass": "HypeFox Card + Free Pass",
  "Mở hộp nhận ngẫu nhiên 1/64 thẻ linh vật HypeFox Foil cùng 01 vé vào phòng đấu giá.":
    "Reveal 1 of 64 foil HypeFox mascot collector cards plus 01 free auction pass.",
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
  "Thiết bị làm việc & phụ kiện công nghệ tuyển chọn":
    "Curated workspace gear & verified tech accessories",
  "Thêm vào giỏ": "Add to Cart",
  "Thêm vào giỏ hàng": "Add to Cart",
  "Chọn kích cỡ": "Select Size",
  "Tỷ lệ công khai": "Disclosed Odds",
  "Chạm để lật xem mặt sau": "Tap to flip card",
  "Chạm thẻ để xem hồ sơ": "Tap card for dossier",
  "Điểm kiểm định": "Inspect Points",
  "Giá hiện tại": "Current bid",
  "Giỏ": "Cart",
  "Hiển thị": "Showing",
  "sản phẩm.": "items.",
  "sản phẩm": "items",
  "Tái chế": "Upcycled",
  "Chọn đúng món độc bản với tồn kho thực tế, ảnh soi khuyết điểm cận cảnh và đánh giá khóa riêng cho người đã mua.":
    "Pick one-of-a-kind finds with real stock counts, macro flaw photos, and verified-buyer-only reviews.",
  "Tìm áo khoác vintage, máy ảnh film, gốm sứ, đồng hồ cổ…":
    "Search vintage jackets, film cameras, ceramics, vintage watches…",
  "Quy trình thanh toán & Escrow 48 giờ tương tác":
    "Interactive 48-Hour Payment & Escrow Flow",
  "Bấm chọn từng bước để xem trực quan 3D ai đang giữ tiền cùng quyền lợi của người mua & người bán.":
    "Select each step to visualize in 3D who holds the funds alongside buyer & seller safeguards.",
  "Giải ngân & khấu trừ thuế 1,5%": "Payout & 1.5% Tax Withholding",
  "Tự động chuyển Ví Người bán": "Auto-transfer to Seller Wallet",
  "Người mua kiểm nghiệm thực tế": "Buyer physical verification",
  "Đối chiếu tình trạng & số đo thực tế trong 48h":
    "Verify condition & real measurements within 48h",
  "Đồng hồ 48 giờ chỉ bắt đầu chạy sau khi đơn vị vận chuyển xác nhận giao hàng thành công đến tay người mua.":
    "The 48-hour clock only starts once the carrier confirms physical delivery to the buyer.",
  "Bảo vệ người bán": "Seller Protection",
  "BẢO VỆ NGƯỜI BÁN": "SELLER PROTECTION",
  "Bảo vệ người mua": "Buyer Protection",
  "BẢO VỆ NGƯỜI MUA": "BUYER PROTECTION",
  "Quét tem QR Passport đối chiếu hồ sơ 12 bước; có 48 giờ bấm khiếu nại ngay nếu sai mô tả.":
    "Scan the QR Passport to match the 12-step report; file an instant dispute within 48h if mismatched.",
  "Hồ sơ kiểm định gốc & ảnh chụp trước đóng gói bảo vệ người bán trước khiếu nại sai sự thật.":
    "Original inspection logs and pre-packing photos shield sellers from false disputes.",
  "Giá trị món hàng giả định": "Simulated Item Value",
  "Miễn phí (đơn > 500k)": "Free (orders > 500k)",
  "Người mua thanh toán": "Buyer Pays",
  "Khấu trừ thuế người bán (1,5%)": "Seller Tax Withholding (1.5%)",
  "Thực nhận Ví Người bán (sau 48h)": "Seller Net Payout (after 48h)",
  "Kiểm định 12 bước & Tiêu chuẩn chấm điểm Cond":
    "12-Step Verification & Cond Grading Standards",
  "Đóng gói Kraft không rác nhựa & Tem QR chống mở":
    "Zero-Plastic Kraft Packaging & Tamper-Evident QR Seal",
  "Linh vật kiểm định HypeFox Lab": "HypeFox Lab Inspector Mascot",
  "Chính sách hoàn tiền & Giải quyết tranh chấp SLA":
    "Refund Policy & Dispute Resolution SLA",
  "Gửi khiếu nại": "File a Dispute",

  // Auction Lobby & Entered Auction Room
  "Sảnh phòng đấu giá đồ sưu tầm": "Collectibles Auction Lobby",
  "Kéo xoay vòng 3D để xem trước các phòng đấu giá đang mở, chọn phòng phù hợp rồi bấm vào phòng riêng để mở cổng vé và trả giá trực tiếp.":
    "Drag the 3D carousel ring to preview open rooms, then enter a room to unlock your ticket gate and bid live.",
  "Gốm & Di sản": "Ceramics & Heritage",
  "Cổ vật gốm men lam, trang sức bạc & đồ sưu tầm độc bản":
    "Blue-glaze ceramics, sterling silver & heirloom finds",
  "Máy ảnh Film 35mm": "35mm Film Cameras",
  "Body máy ảnh cơ, ống kính vintage & phụ kiện nhiếp ảnh":
    "Mechanical bodies, vintage lenses & analog photo gear",
  "Máy chơi game cầm tay, bàn phím cơ & thiết bị âm thanh cổ":
    "Retro handhelds, mechanical keyboards & classic audio",
  "Đồng hồ & Phụ kiện": "Watches & Accessories",
  "Đồng hồ kim cổ điển, kính gọng và túi da kiểm định 12 bước":
    "Classic analog watches, frames & 12-step leather bags",
  "Đồ sưu tầm tuyển chọn": "Curated Collectibles",
  "Cọc vào phòng": "Room Deposit",
  "Hoàn cọc 100% nếu không thắng · Escrow 48h":
    "100% deposit refund if outbid · 48h Escrow",
  "Quay lại sảnh phòng": "Back to Lobby",
  "Đang đấu": "Live",
  "Đã chốt": "Sold",
  "Hết lượt": "Ended",
  "Chờ": "Queued",
  "Đang chờ lượt": "Awaiting Turn",
  "Soi chi tiết": "Zoom Inspect",
  "Tình trạng": "Condition",
  "12 bước QR": "12-Step QR",
  "Giá dẫn đầu hiện tại": "Current Leading Bid",
  "Giá khởi điểm": "Starting Bid",
  "Đã hết lượt": "Lot Ended",
  "Chờ mở lượt": "Waiting to Open",
  "Đặt giá tối thiểu": "Place Min Bid",
  "Lịch sử gõ búa & trả giá": "Hammer & Bid History",
  "Chưa có lượt trả giá nào cho lô hiện tại.": "No bids placed on this lot yet.",
  "Người đăng bán:": "Listed by:",
  "Đã kiểm định bởi H²H": "Verified by H²H",
  "Mở cổng vé bằng Free Pass": "Unlock with Free Pass",
  "Mở cổng bằng cọc ví": "Unlock with Wallet Deposit",
  "Ví H²H của bạn": "Your H²H Wallet",
  "+ Nạp demo 200k": "+ Top-up 200k Demo",
  "Bước giá tối thiểu:": "Min increment:",

  // Marketplace
  "Sàn đồ cũ đã kiểm định": "Verified Secondhand Marketplace",
  "Hơn 200 món đồ tuyển chọn đã đo kích thước thật, chụp ảnh lỗi thực tế và bảo vệ thanh toán Escrow 48 giờ.":
    "200+ curated finds with true measurements, disclosed flaw photos, and 48-hour Escrow protection.",
  "Tất cả": "All",
  "Sắp xếp:": "Sort:",
  "Mới nhất": "Newest",
  "Giá thấp đến cao": "Price: Low to High",
  "Giá cao đến thấp": "Price: High to Low",
  "Đánh giá cao nhất": "Highest Rated",
  "Bộ lọc": "Filters",
  "Xóa lọc": "Clear Filters",
  "Lọc nâng cao": "Advanced Filters",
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
  "Vintage & Streetwear": "Vintage & Streetwear",
  "+ Giỏ": "+ Cart",
  "Đã thêm": "Added",
  "Xem nhanh": "Quick View",
  "Ảnh thực tế": "Real Photos",
  "Phóng to": "Zoom",
  "Mô tả & tình trạng": "Description & Condition",
  "Đánh giá từ người mua": "Buyer Reviews",
  "Chưa có đánh giá nào.": "No reviews yet.",
  "Gửi đánh giá": "Submit Review",
  "Trang trước": "Previous",
  "Trang sau": "Next",
  "Freeship > 500k": "Free Shipping > 500k",
  "Tìm tên sản phẩm, mã hàng, chất liệu…":
    "Search item name, SKU, material…",

  // Journal
  "Chuyện đồ cũ & chuẩn kiểm định.": "Thrift Stories & Verification Standards.",
  "Chuyện đồ cũ và quy trình kiểm định": "Thrift Stories & Verification Standards",
  "Tất cả ấn phẩm": "All Issues",
  "Kiểm định Cond": "Cond Grading",
  "Bền vững": "Sustainability",
  "Đấu giá C2C": "C2C Auctions",
  "Sưu tầm & Blindbox": "Collecting & Blindbox",
  "Đã theo dõi số mới": "Subscribed to Issues",
  "Đăng ký nhận số mới": "Subscribe to New Issues",
  "Ban Biên Tập H²H": "H²H Editorial Desk",
  "Đọc trọn bài viết": "Read Full Story",
  "Đọc ngay": "Read Story",
  "Đọc bài tiêu điểm": "Read Cover Story",

  // Policies Center & 3D Trust Shield
  "HYPE2HAND TRUST & SAFETY · NĐ 117/2025 · LUẬT 91/2025":
    "HYPE2HAND TRUST & SAFETY · DECREE 117/2025 · LAW 91/2025",
  "An toàn giao dịch, kiểm định 12 bước & bảo chứng 3D minh bạch.":
    "Transaction safety, 12-step verification & interactive 3D assurance.",
  "Mọi đơn hàng Blindbox B2C, Sàn đồ cũ và Phòng đấu giá C2C đều vận hành dưới cùng một lá chắn bảo vệ: khóa tiền Escrow 48 giờ, công khai lỗi thực tế và hoàn 100% khi sai cam kết.":
    "Every B2C Blindbox, Marketplace order, and C2C Auction runs under one unified shield: 48-hour Escrow hold, upfront flaw disclosure, and 100% refund when promises aren't met.",
  "Khám phá sàn đồ cũ": "Explore Marketplace",
  "Escrow 48h & Phí": "48h Escrow & Fees",
  "Kiểm định 12 bước": "12-Step Inspection",
  "Thang chấm Cond": "Cond Grading Scale",
  "Hoàn tiền & Tranh chấp": "Refunds & Disputes",
  "Bảo mật & Pháp lý": "Security & Legal",
  "Hỏi đáp nhanh": "Quick FAQ",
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
  "Kéo xoay 360°": "Drag 360°",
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
  "Cơ chế bảo chứng dòng tiền": "Escrow Flow & Fee Architecture",
  "Hành trình tiền Escrow 48h & Bộ tính thuế tự động":
    "48h Escrow Journey & Live Tax Simulator",
  "Bấm vào từng bước để xem quyền lợi của người mua, trách nhiệm người bán và tính thử tiền thực nhận C2C.":
    "Click any step to inspect buyer protections, seller duties, and estimate C2C net payout.",
  "Xác nhận đơn & niêm phong": "Order Confirmed & Sealed",
  "Khóa tiền trong kho Escrow": "Funds Locked in Escrow Vault",
  "48 giờ kiểm tra & đối chiếu QR": "48h Physical & QR Inspection",
  "Giải ngân tự động hoặc Hoàn 100%": "Auto Release or 100% Refund",
  "Tính thử phí & thuế C2C": "C2C Fee & Tax Simulator",
  "Giá bán dự kiến": "Estimated Sale Price",
  "Giá trị giao dịch": "Order Amount",
  "Phí nền tảng H²H": "H²H Platform Fee",
  "Thuế khấu trừ (1,5%)": "Tax Withholding (1.5%)",
  "Thực nhận về Ví H²H": "Net Payout to H²H Wallet",
  "Đóng gói 3D & Kiểm định chuẩn": "3D Packaging & Lab Inspection",
  "Quy trình 12 bước kiểm định & vệ sinh UV": "12-Step Inspection & UV Sanitization",
  "Mỗi món đồ đều được đo đạc, soi cận cảnh, khử khuẩn UV-C và cấp QR Passport trước khi lên sàn.":
    "Every piece is measured, macro-inspected, UV-C sanitized, and issued a QR Passport.",
  "Thang chấm điểm tình trạng Cond": "Condition (Cond) Grading Scale",
  "Chọn cấp độ để xem ảnh mẫu 3D, mức độ hoàn thiện và tiêu chuẩn công khai lỗi.":
    "Select a grade to preview 3D studio specimens, integrity bar, and flaw-disclosure standards.",
  "Độ hoàn thiện ngoại quan": "Cosmetic Integrity",
  "Hoàn tiền 100% & Giải quyết tranh chấp": "100% Refund SLA & Dispute Resolution",
  "Bảo mật hệ thống & Quyền riêng tư": "System Security & Privacy Rights",
  "Hạ tầng kỹ thuật & tuân thủ Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15":
    "Technical Infrastructure & Personal Data Protection Law 91/2025/QH15",
  "Câu hỏi thường gặp": "Frequently Asked Questions",
  "Tìm nhanh theo từ khóa: Escrow, thuế, hoàn tiền, QR…":
    "Quick search: Escrow, tax, refund, QR…",

  // Account & Checkout & Auth
  "Tài khoản Hype2Hand": "Hype2Hand Account",
  "Tạo tài khoản mới": "Create New Account",
  "Tên hiển thị": "Display Name",
  "Mật khẩu": "Password",
  "Tối thiểu 8 ký tự": "Minimum 8 characters",
  "Cho phép dán mật khẩu từ trình quản lý mật khẩu.":
    "Password manager paste is fully supported.",
  "Đang xác thực…": "Authenticating…",
  "Tạo tài khoản": "Create Account",
  "Chưa có tài khoản? Tạo tài khoản mới": "New here? Create an account",
  "Đã có tài khoản? Quay lại đăng nhập": "Already have an account? Sign in",
  "Tài khoản thành viên": "Member Account",
  "Ví Hype2Hand": "Hype2Hand Wallet",
  "Nạp demo 200.000₫": "Top-up 200,000₫ Demo",
  "Rút 100.000₫ (0₫ phí)": "Withdraw 100,000₫ (0₫ fee)",
  "Kênh người bán C2C": "C2C Seller Studio",
  "Đăng ký bán lại món đồ cũ": "Register to Resell Secondhand",
  "Thanh toán & Bảo vệ Escrow 48h": "Checkout & 48h Escrow Protection",
  "Hoàn tất đơn hàng của bạn": "Complete Your Order",
  "Chưa có sản phẩm nào trong giỏ hàng": "Your cart is currently empty",
  "1. Thông tin giao hàng": "1. Shipping Information",
  "2. Phương thức thanh toán": "2. Payment Method",
  "Tóm tắt đơn hàng": "Order Summary",
  "Chờ thanh toán": "Pending Payment",
  "Đã thanh toán": "Paid",
  "Đã xác nhận": "Confirmed",
  "Sẵn sàng giao": "Ready to Ship",
  "Đang giao": "In Transit",
  "Đã giao": "Delivered",
  "Hoàn tất": "Completed",
  "Đã hủy": "Cancelled",
  "Hết hạn": "Expired",
  "COD khi nhận": "Cash on Delivery",
  "Đã cọc 10%": "10% Deposited",
  "Chưa trả": "Unpaid",
  "Đơn hàng đã được ghi nhận": "Order Confirmed",
  "Đơn Blindbox B2C": "B2C Blindbox Order",
  "Đơn Sàn đồ cũ": "Marketplace Order",
  "Miễn phí (> 500k)": "Free (> 500k)",
  "Đặt hàng ngay": "Place Order Now",
};

const REGEX_RULES: Array<[RegExp, string | ((...args: string[]) => string)]> = [
  [/^Còn\s+(\d+)\s+hộp$/i, "$1 boxes left"],
  [/^Còn\s+(\d+)$/i, "$1 left"],
  [/^(\d+)\s+ảnh$/i, "$1 photos"],
  [/^BƯỚC\s+(\d+)\s*\/\s*(\d+)$/i, "STEP $1 / $2"],
  [/^(\d+)\s+sản phẩm$/i, "$1 items"],
  [/^(\d+)\s+phòng$/i, "$1 rooms"],
  [/^(\d+)\s+lô$/i, "$1 lots"],
  [/^(\d+)\s+lô tuần tự\s*·\s*(.+)$/i, "$1 sequential lots · $2"],
  [/^Mở phòng\s+(\d+)$/i, "Open Room $1"],
  [/^Xoay chọn phòng\s+(\d+)$/i, "Select Room $1"],
  [/^PHÒNG\s+(\d+)$/i, "ROOM $1"],
  [/^Phòng\s+(\d+)$/i, "Room $1"],
  [/^Lô\s+#(\d+)$/i, "Lot #$1"],
  [/^BỤC TRƯNG BÀY LÔ\s+#(\d+)$/i, "SHOWCASE LOT #$1"],
  [/^Quay về Lô\s+#(\d+)\s+đang đấu$/i, "Back to Live Lot #$1"],
  [/^(\d+)\s+phút đọc$/i, "$1 min read"],
  [/^(\d+)\s+phút$/i, "$1 min"],
  [/^Bình luận\s*\((\d+)\)$/i, "Comments ($1)"],
  [/^(\d+)\s+vé miễn phí$/i, "$1 free passes"],
  [/^(\d+)\s+vé$/i, "$1 passes"],
  [/^Giá hiện tại\s+(.+)$/i, "Current bid $1"],
  [/^Phân loại:\s*(.+)$/i, "Variant: $1"],
  [/^Bước\s+(\d+)$/i, "Step $1"],
  [/^BƯỚC\s+(\d+)$/i, "STEP $1"],
  [/^Trang\s+(\d+)\s*\/\s*(\d+)$/i, "Page $1 / $2"],
  [/^Hiển thị\s+(\d+)\s*–\s*(\d+)\s*\/\s*(\d+)\s+sản phẩm$/i, "Showing $1–$2 of $3 items"],
  [/^\+(\d+)\s+bước\s*\((.+)\)$/i, "+$1 step ($2)"],
  [/^Đang giữ Escrow:\s*(.*)$/i, "In Escrow Hold: $1"],
  [/^●\s*Đang đấu giá$/i, "● Live Auction"],
  [/^●\s*Sắp mở phiên$/i, "● Opening Soon"],
  [/^Chu kỳ phòng\s+(\d+s)\s*·\s*(\d+)\s+hồi gõ búa$/i, "Cycle $1 · $2 hammer calls"],
  [/^© 2026 Hype2Hand · Đống Đa, Hà Nội · Liên hệ hỗ trợ:\s*(.+)$/i, "© 2026 Hype2Hand · Dong Da, Hanoi · Support: $1"],
  [/^Độ hoàn thiện:\s*(.+)$/i, "Integrity: $1"],
  [/^Đăng ký nhận bài mới\s*·\s*(\d+)$/i, "Subscribe to new stories · $1"],
  [/^Chào mừng trở lại,\s*(.+)$/i, "Welcome back, $1"],
];

const INLINE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bKéo ngang để chọn phòng\b/g, "Drag horizontally to browse rooms"],
  [/\bhoặc dùng vé miễn phí\b/g, "or use a Free Pass"],
  [/\bCọc vào phòng:\b/g, "Room deposit:"],
  [/\bMua thêm\b/g, "Add"],
  [/\bđể được miễn phí vận chuyển \(phí chuẩn 30\.000₫\)\./g, "more for free shipping (standard 30,000₫)."],
  [/\bBÀI TIÊU ĐIỂM\b/g, "COVER STORY"],
  [/\bVai trò:\b/g, "Roles:"],
  [/\bNgười mua:\b/g, "Buyer:"],
  [/\bNgười bán:\b/g, "Seller:"],
  [/\bQuyền lợi người mua\b/g, "Buyer Protection"],
  [/\bTrách nhiệm người bán\b/g, "Seller Guarantee"],
  [/\bBÊN XỬ LÝ\b/g, "HANDLED BY"],
  [/\bHệ thống Hype2Hand\b/g, "Hype2Hand System"],
  [/\bTài khoản bảo chứng Escrow\b/g, "Escrow Vault Account"],
  [/\bPhản hồi tối đa\b/g, "Max response"],
  [/\bNĐ 117\/2025\b/g, "Decree 117/2025"],
  [/\bLuật 91\/2025\b/g, "Law 91/2025"],
];

export function translateViToEn(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  // Preserve leading/trailing whitespace around inline text nodes
  const lead = raw.match(/^\s*/)?.[0] ?? "";
  const trail = raw.match(/\s*$/)?.[0] ?? "";

  const exact = EXACT_MAP[trimmed];
  if (exact) return `${lead}${exact}${trail}`;

  for (const [pattern, replacement] of REGEX_RULES) {
    if (pattern.test(trimmed)) {
      const result =
        typeof replacement === "function"
          ? trimmed.replace(pattern, replacement)
          : trimmed.replace(pattern, replacement);
      return `${lead}${result}${trail}`;
    }
  }

  // Try translating dot-separated segments (e.g. "Gốm & Di sản · Kéo ngang để chọn phòng")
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

  // Fallback inline phrase replacements
  let updated = trimmed;
  for (const [re, rep] of INLINE_REPLACEMENTS) {
    updated = updated.replace(re, rep);
  }
  if (updated !== trimmed) {
    return `${lead}${updated}${trail}`;
  }

  return raw;
}
