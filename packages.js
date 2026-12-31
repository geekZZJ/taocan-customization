const packages = [
  {
    id: 1,
    code: "套餐一",
    name: "米油刚需生活包",
    summary: "大米 + 菜籽油，日常刚需组合",
    items: [
      "郭府御贡大米 5kg × 2袋",
      "金龙鱼一级压榨非转基因菜籽油 1桶（净含量 10L）",
    ],
    images: [
      { src: "/images/package1/rice.jpg", alt: "郭府御贡大米" },
      { src: "/images/package1/oil.jpg", alt: "金龙鱼菜籽油" },
    ],
    ready: true,
  },
  {
    id: 2,
    code: "套餐二",
    name: "健康检测养护包",
    summary: "血压计 + 艾草热敷，居家健康护理",
    items: [
      "鱼跃大屏语音电子血压计 YE660D",
      "杰惠艾草肩颈腰热敷礼盒（肩颈垫 1件 + 腰背垫 1件）",
    ],
    images: [
      { src: "/images/package2/bp.jpg", alt: "鱼跃电子血压计" },
      { src: "/images/package2/heat.jpg", alt: "艾草肩颈腰热敷礼盒" },
    ],
    ready: true,
  },
  {
    id: 3,
    code: "套餐三",
    name: "滋补休闲便民包",
    summary: "坚果礼盒 + 保温杯，休闲滋补组合",
    items: [
      "贵合盛（食用菌）1盒",
      "沃隆（坚果）低糖山珍坚果礼盒 1盒",
      "金力保温杯 1个（净含量 500ml）",
    ],
    images: [
      { src: "/images/package3/mushroom.jpg", alt: "贵合盛食用菌礼盒" },
      { src: "/images/package3/nuts.jpg", alt: "沃隆坚果福礼" },
      { src: "/images/package3/cup.jpg", alt: "金力保温杯" },
    ],
    ready: true,
  },
  {
    id: 4,
    code: "套餐四",
    name: "床上用品四件套",
    summary: "被套、床单、枕套，卧室换新组合",
    items: [
      "梦香悦被套 1床",
      "床单 1床",
      "枕套 2个",
    ],
    images: [{ src: "/images/package4/bedding.jpg", alt: "梦香悦床上用品四件套" }],
    ready: true,
  },
];

function getPackageById(id) {
  return packages.find((item) => item.id === Number(id)) || null;
}

module.exports = { packages, getPackageById };
