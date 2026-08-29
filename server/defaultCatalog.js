/**
 * Каталог по умолчанию, встроенный в код (а не только в data/items.json).
 * Нужен на случай, если хостинг монтирует поверх директории data/
 * собственный персистентный том, который может быть пустым при первом
 * запуске (тогда data/items.json из git не виден) — catalog.js в таком
 * случае сам создаст файл на диске из этого каталога.
 */

module.exports = {
  brand: {
    name: 'Вкусно едем',
    banner: '/images/banner/banner.svg',
    logo: '/images/banner/banner.svg',
    vk: 'https://vk.ru/vkusnoedem',
  },
  categories: [
    { id: 'combo', title: 'Комбо-обеды' },
    { id: 'main', title: 'Вторые блюда' },
    { id: 'salad', title: 'Салаты' },
    { id: 'drink', title: 'Напитки' },
    { id: 'dessert', title: 'Десерты' },
  ],
  products: [
    {
      id: 'p1',
      category: 'combo',
      name: 'Комбо дня',
      description: 'Замените составом реального товара из группы ВК',
      price: 350,
      photo: '/images/products/placeholder.svg',
    },
    {
      id: 'p2',
      category: 'main',
      name: 'Куриное филе с гарниром',
      description: 'Замените составом реального товара из группы ВК',
      price: 290,
      photo: '/images/products/placeholder.svg',
    },
    {
      id: 'p3',
      category: 'salad',
      name: 'Салат Цезарь',
      description: 'Замените составом реального товара из группы ВК',
      price: 220,
      photo: '/images/products/placeholder.svg',
    },
    {
      id: 'p4',
      category: 'drink',
      name: 'Морс домашний',
      description: 'Замените составом реального товара из группы ВК',
      price: 90,
      photo: '/images/products/placeholder.svg',
    },
    {
      id: 'p5',
      category: 'dessert',
      name: 'Штрудель яблочный',
      description: 'Замените составом реального товара из группы ВК',
      price: 150,
      photo: '/images/products/placeholder.svg',
    },
  ],
};
