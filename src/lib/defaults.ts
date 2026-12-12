import type { Product, ShopSettings } from "./types";

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: "Giò Chả Dũng Lý",
  tagline: "Làm mới mỗi sáng • Không hàn the • Đóng gói sạch sẽ",
  phone: "039983677",
  zaloPhone: "039983677",
  notificationEmail: process.env.NOTIFICATION_EMAIL || "cdminh410@gmail.com",
  address: "Cơ sở sản xuất gia truyền Giò Chả Dũng Lý — Giao tận nơi & Giao tỉnh",
  deliveryLocalNote:
    "Giao tươi nóng tận nơi trong ngày. Kiểm tra hàng trước khi thanh toán.",
  deliveryProvinceNote:
    "Hút chân không sạch sẽ, đóng thùng xốp giữ lạnh gửi xe hoặc chuyển phát nhanh đi các tỉnh.",
  openHours: "05:30 – 20:30 hằng ngày (kể cả Thứ 7, Chủ nhật & Lễ Tết)",
  bankNote: "Thanh toán khi nhận hàng (COD) hoặc chuyển khoản khi xác nhận đơn.",
};

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: "gio-bo",
    slug: "gio-bo",
    name: "Giò Bò Đặc Biệt",
    shortName: "Giò Bò",
    category: "gio",
    pricePerKg: 320000,
    badge: "Bán chạy nhất",
    description:
      "Thịt bò tươi loại 1 xay nhuyễn mịn cùng tiêu đen nguyên hạt thơm nồng, gói lá chuối tươi hấp chín tới. Miếng giò hồng nâu tự nhiên, đậm vị bò nguyên chất, không pha bột.",
    ingredients: "Thịt bò thăn tươi, nước mắm cốt, tiêu đen hạt, tỏi thơm",
    preservation: "Ngăn mát 5–7 ngày • Hút chân không cấp đông 30 ngày",
    image: "/api/media/gio-bo.jpg",
    available: true,
    sortOrder: 1,
  },
  {
    id: "gio-lon",
    slug: "gio-lon",
    name: "Giò Lợn (Giò Lụa) Gia Truyền",
    shortName: "Giò Lợn",
    category: "gio",
    pricePerKg: 190000,
    badge: "Chuẩn vị truyền thống",
    description:
      "Làm từ thịt nạc mông lợn nóng vừa ra lò buổi sớm, kết hợp nước mắm cốt đậm đà. Mặt cắt mịn có lỗ khí tự nhiên, giòn dai vừa phải — tuyệt đối không hàn the, không phụ gia.",
    ingredients: "Thịt nạc mông lợn tươi nóng, nước mắm cốt truyền thống",
    preservation: "Ngăn mát 4–6 ngày • Hút chân không giữ lạnh giao tỉnh",
    image: "/api/media/gio-lon.jpg",
    available: true,
    sortOrder: 2,
  },
  {
    id: "gio-thu",
    slug: "gio-thu",
    name: "Giò Thủ (Giò Xào) Mộc Nhĩ",
    shortName: "Giò Thủ",
    category: "gio",
    pricePerKg: 210000,
    badge: "Giòn sần sật",
    description:
      "Tai, mũi, lưỡi lợn làm sạch kỹ lưỡng, xào săn thơm cùng mộc nhĩ, nấm hương và tiêu sọ Bắc rồi ép khuôn chặt tay. Vị giòn béo hài hòa, ăn kèm dưa hành cực kỳ đưa cơm.",
    ingredients: "Tai mũi lưỡi lợn tươi, mộc nhĩ, nấm hương, tiêu sọ Bắc",
    preservation: "Ngăn mát 7–10 ngày • Rất tiện mang biếu và gửi đi xa",
    image: "/api/media/gio-thu.jpg",
    available: true,
    sortOrder: 3,
  },
  {
    id: "cha-que",
    slug: "cha-que",
    name: "Chả Quế Nướng Vàng",
    shortName: "Chả Quế",
    category: "cha-moc",
    pricePerKg: 210000,
    badge: "Thơm dịu tự nhiên",
    description:
      "Thịt lợn tươi xay dẻo kết hợp bột quế nguyên chất, nướng chín vàng ruộm lớp vỏ ngoài. Miếng chả thơm lừng, mềm ngọt tự nhiên, hợp ăn cơm, xôi trắng, bánh cuốn hay bánh dày.",
    ingredients: "Thịt nạc & mỡ gáy tươi, bột quế tự nhiên, nước mắm cốt",
    preservation: "Ngăn mát 5–7 ngày • Áp chảo hoặc nồi chiên không dầu 3 phút",
    image: "/api/media/cha-que.jpg",
    available: true,
    sortOrder: 4,
  },
  {
    id: "cha-com",
    slug: "cha-com",
    name: "Chả Cốm Dẻo Thơm",
    shortName: "Chả Cốm",
    category: "cha-moc",
    pricePerKg: 220000,
    badge: "Được ưa thích",
    description:
      "Mọc thịt tươi trộn cốm non dẻo ngọt, chiên ngập dầu mới mỗi mẻ để giữ trọn hương thơm. Bên ngoài vàng giòn nhẹ, bên trong mềm dẻo bùi vị cốm — trẻ nhỏ và người lớn đều mê.",
    ingredients: "Mọc thịt lợn tươi, cốm non dẻo, gia vị truyền thống",
    preservation: "Ngăn mát 4–5 ngày • Cấp đông 30 ngày, chiên lại giòn thơm",
    image: "/api/media/cha-com.jpg",
    available: true,
    sortOrder: 5,
  },
  {
    id: "cha-moc",
    slug: "cha-moc",
    name: "Chả Mọc Các Loại",
    shortName: "Chả Mọc",
    category: "cha-moc",
    pricePerKg: 185000,
    badge: "Đa dạng theo yêu cầu",
    description:
      "Đầy đủ các loại chả và mọc làm mới mỗi sáng: Chả mỡ chiên vàng mềm béo, Mọc sống (giò sống) xay mịn nấu canh/nhồi đậu, Chả mọc nấm hương thơm ngọt. Bán theo cân linh hoạt.",
    ingredients: "Thịt lợn tươi nóng xay trong ngày, mỡ phần, nấm hương (tùy loại)",
    preservation: "Mọc sống dùng ngon nhất trong 2 ngày mát hoặc cấp đông",
    variants: [
      "Chả mỡ chiên vàng",
      "Mọc sống (giò sống) tươi",
      "Chả mọc nấm hương",
    ],
    image: "/api/media/hero-gio-cha.jpg",
    available: true,
    sortOrder: 6,
  },
];

export const ORDER_STATUS_LABELS: Record<
  string,
  { label: string; color: string }
> = {
  new: { label: "Mới đặt", color: "bg-amber-50 text-amber-800 border-amber-200" },
  confirmed: {
    label: "Đã xác nhận",
    color: "bg-sky-50 text-sky-800 border-sky-200",
  },
  preparing: {
    label: "Đang làm hàng",
    color: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  shipping: {
    label: "Đang giao hàng",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  completed: {
    label: "Hoàn thành",
    color: "bg-green-100 text-green-900 border-green-300",
  },
  cancelled: {
    label: "Đã hủy",
    color: "bg-stone-100 text-stone-600 border-stone-200",
  },
};

export const PACKAGING_LABELS: Record<string, string> = {
  "banana-leaf": "Gói lá chuối truyền thống",
  vacuum: "Hút chân không giữ lạnh (khuyên dùng gửi tỉnh)",
  sliced: "Cắt sẵn lát gọn gàng",
};

export const DELIVERY_LABELS: Record<string, string> = {
  local: "Giao hàng tận nơi",
  province: "Giao tỉnh (hút chân không + thùng giữ lạnh)",
};
