// Каталог товаров.
// Замените photo на реальные фото из группы ВК (или ссылку https://vk.ru/... /или
// файл, положенный в webapp/img/products/), а name/price/category — на реальные данные.
// id должен быть уникальным для каждого товара.

const CATALOG = {
  brand: {
    name: "Вкусно едем",
    banner: "img/banner.svg", // ЗАМЕНИТЕ на баннер бренда из группы ВК
    vk: "https://vk.ru/vkusnoedem"
  },
  categories: [
    { id: "combo", title: "Комбо-обеды" },
    { id: "main", title: "Вторые блюда" },
    { id: "salad", title: "Салаты" },
    { id: "drink", title: "Напитки" },
    { id: "dessert", title: "Десерты" }
  ],
  products: [
    {
      id: "p1",
      category: "combo",
      name: "Комбо дня",
      description: "Замените описанием реального товара из группы ВК",
      price: 350,
      photo: "img/products/placeholder.svg"
    },
    {
      id: "p2",
      category: "main",
      name: "Куриное филе с гарниром",
      description: "Замените описанием реального товара из группы ВК",
      price: 290,
      photo: "img/products/placeholder.svg"
    },
    {
      id: "p3",
      category: "salad",
      name: "Салат Цезарь",
      description: "Замените описанием реального товара из группы ВК",
      price: 220,
      photo: "img/products/placeholder.svg"
    },
    {
      id: "p4",
      category: "drink",
      name: "Морс домашний",
      description: "Замените описанием реального товара из группы ВК",
      price: 90,
      photo: "img/products/placeholder.svg"
    },
    {
      id: "p5",
      category: "dessert",
      name: "Штрудель яблочный",
      description: "Замените описанием реального товара из группы ВК",
      price: 150,
      photo: "img/products/placeholder.svg"
    }
  ]
};
