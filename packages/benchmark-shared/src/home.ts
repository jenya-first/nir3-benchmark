export const homeContent = {
  hero: {
    title: 'Профессиональный подбор автомасел',
    secondaryTitle: 'Более 20 лет в грузоперевозках',
    description: 'Моторные масла и запчасти с опорой на практический опыт эксплуатации техники.',
    primaryLink: { href: '/showcases/motor-oils', label: 'На витрину' },
    secondaryLink: { href: '/catalogs', label: 'Каталоги' },
  },
  categories: [
    {
      href: '/catalogs/motornye-masla',
      name: 'Моторные масла',
      action: 'Каталог',
      image: '/design/images/engineOils/canister.webp',
    },
    {
      href: '/catalogs/oils',
      name: 'Выбор запчастей',
      action: 'Выбрать',
      image: '/design/images/engineOils/carPartsCloseUp.webp',
    },
    {
      href: '/catalogs/soputstvuyuschie-tovary',
      name: 'Всё для техобслуживания',
      action: 'Каталог',
      image: '/design/images/engineOils/caPartsForMaintenanceCloseUp.webp',
    },
    {
      href: '/catalogs/aksessuary',
      name: 'Аксессуары',
      action: 'Каталог',
      image: '/assets/catalog-2-480x320.webp',
    },
    {
      href: '/catalogs/avtohimiya',
      name: 'Автохимия',
      action: 'Каталог',
      image: '/assets/catalog-4-480x320.webp',
    },
    {
      href: '/catalogs/avtomasla',
      name: 'Технические жидкости',
      action: 'Каталог',
      image: '/assets/catalog-5-480x320.webp',
    },
  ],
  brands: [
    { name: 'ZIC', image: '/design/icons/zic.svg' },
    { name: 'KIXX', image: '/design/icons/kixx.svg' },
    { name: 'TESMA', image: '/design/icons/tesma.svg' },
    { name: 'TAKAYAMA', image: '/design/icons/takayama.svg' },
    { name: 'ROLF', image: '/design/icons/rolf.svg' },
  ],
  benefits: [
    {
      title: 'Справедливые цены согласно качеству',
      text: 'Закупаем товар в соотношении стоимости с качеством.',
      icon: '/design/icons/price.svg',
    },
    {
      title: 'Защита от подделки',
      text: 'Работаем с производителями и официальными дистрибьюторами.',
      icon: '/design/icons/protection.svg',
    },
    {
      title: 'Продаём то, чем пользуемся сами',
      text: 'Обслуживаем технику маслами и запчастями из ассортимента.',
      icon: '/design/icons/check.svg',
    },
  ],
  steps: [
    {
      before: 'Выберите',
      accent: 'нужную',
      after: 'категорию',
      image: '/design/images/tonus/checkRound.svg',
      tone: 'dark',
    },
    {
      before: 'Сравните',
      accent: 'характеристики',
      after: 'товаров',
      image: '/design/images/tonus/expert.svg',
      tone: 'light',
    },
    {
      before: 'Получите',
      accent: 'актуальные',
      after: 'данные о цене',
      image: '/design/images/tonus/cloudData.svg',
      tone: 'light',
    },
  ],
  cta: {
    title: 'Узнать о возможностях каталога',
    text: 'Перейдите к фиксированному ассортименту моторных масел и запчастей.',
    link: { href: '/catalogs', label: 'Открыть каталоги' },
  },
} as const;
