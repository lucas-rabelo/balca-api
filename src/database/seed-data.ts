import type { PlanName } from '../modules/stores/domain/store';

/**
 * Lojas modelo ficticias do seed (mesmos dados da demonstracao).
 * Credenciais ficticias apenas para ambiente local — ver README.
 */
export const SEED_ADMIN = { email: 'admin@balca.app.br', name: 'Admin L&E' };
export const SEED_PASSWORD = 'BalcaDemo123!';

export interface SeedProduct {
  name: string; description: string; price: number; oldPrice?: number;
  category: string; image: string; tag?: string;
  addons?: Array<{ name: string; price: number }>;
}
export interface SeedStore {
  slug: string; name: string; segment: string; tagline: string; cover: string;
  promo: string; deliveryFee: number; deliveryTime: string; minOrder: number;
  freeDeliveryAbove: number; whatsapp: string; ownerName: string; email: string;
  plan: PlanName; address: string; hours: string; color: string;
  categories: string[]; products: SeedProduct[];
}

export const SEED_STORES: SeedStore[] = [
  {
    slug: 'pizzaria-modelo', name: 'Pizzaria Modelo', segment: 'Pizzaria',
    tagline: 'Pizza artesanal saindo do forno a lenha', cover: '/images/cover-pizzaria.jpg',
    promo: 'Terça a quinta: borda recheada grátis nas pizzas grandes',
    deliveryFee: 6, deliveryTime: '35–50 min', minOrder: 30, freeDeliveryAbove: 120,
    whatsapp: '5516999999999', ownerName: 'Equipe Pizzaria Modelo',
    email: 'loja@pizzaria-modelo.balca.app.br', plan: 'Catálogo',
    address: 'Rua das Flores, 123 — Centro', hours: 'Ter a dom, 18h às 23h', color: '#c2410c',
    categories: ['Pizzas', 'Bordas e adicionais', 'Bebidas', 'Sobremesas'],
    products: [
      { name: 'Pizza Calabresa', description: 'Molho de tomate, mussarela, calabresa fatiada, cebola e orégano.', price: 49.9, oldPrice: 59.9, category: 'Pizzas', image: '/images/pizza-calabresa.jpg', tag: 'Mais pedida',
        addons: [{ name: 'Borda de catupiry', price: 9 }, { name: 'Queijo extra', price: 8 }, { name: 'Azeitona preta', price: 4 }] },
      { name: 'Pizza Marguerita', description: 'Molho, mussarela de búfala, tomate fresco e manjericão.', price: 54.9, category: 'Pizzas', image: '/images/pizza-marguerita.jpg',
        addons: [{ name: 'Borda de catupiry', price: 9 }, { name: 'Queijo extra', price: 8 }] },
      { name: 'Pizza Frango com Catupiry', description: 'Frango desfiado temperado, catupiry original e milho.', price: 52.9, category: 'Pizzas', image: '/images/pizza-frango.jpg',
        addons: [{ name: 'Borda de cheddar', price: 9 }, { name: 'Bacon crocante', price: 7 }] },
      { name: 'Pizza Portuguesa', description: 'Presunto, mussarela, ovo, cebola, pimentão e azeitona.', price: 56.9, category: 'Pizzas', image: '/images/pizza-portuguesa.jpg' },
      { name: 'Borda recheada avulsa', description: 'Para acompanhar qualquer pizza: catupiry, cheddar ou chocolate.', price: 9, category: 'Bordas e adicionais', image: '/images/borda.jpg' },
      { name: 'Refrigerante 2L', description: 'Coca-Cola, Guaraná ou Fanta. Gelado.', price: 14, category: 'Bebidas', image: '/images/refrigerante.jpg' },
      { name: 'Suco natural 500ml', description: 'Laranja, maracujá ou limão, feito na hora.', price: 12, category: 'Bebidas', image: '/images/suco.jpg' },
      { name: 'Brownie com sorvete', description: 'Brownie quentinho com bola de sorvete de creme.', price: 18, category: 'Sobremesas', image: '/images/brownie.jpg', tag: 'Novo' },
    ],
  },
  {
    slug: 'hortifruti-modelo', name: 'Hortifruti Modelo', segment: 'Hortifruti',
    tagline: 'Frutas e verduras fresquinhas todo dia', cover: '/images/cover-hortifruti.jpg',
    promo: 'Cesta da semana com 20% off até sábado',
    deliveryFee: 5, deliveryTime: '60–90 min', minOrder: 25, freeDeliveryAbove: 100,
    whatsapp: '5516999999999', ownerName: 'Equipe Hortifruti Modelo',
    email: 'loja@hortifruti-modelo.balca.app.br', plan: 'Catálogo',
    address: 'Av. Central, 750 — Centro', hours: 'Seg a sáb, 7h às 19h', color: '#12824e',
    categories: ['Frutas', 'Verduras', 'Mercearia', 'Ofertas da semana'],
    products: [
      { name: 'Banana prata (kg)', description: 'Cacho selecionado, no ponto de comer.', price: 7.99, category: 'Frutas', image: '/images/banana.jpg' },
      { name: 'Maçã gala (kg)', description: 'Docinha e crocante, direto do produtor.', price: 12.9, oldPrice: 15.9, category: 'Ofertas da semana', image: '/images/maca.jpg', tag: 'Oferta' },
      { name: 'Morango bandeja 250g', description: 'Selecionado um a um, sem machucados.', price: 9.9, category: 'Frutas', image: '/images/morango.jpg' },
      { name: 'Alface crespa (un)', description: 'Colhida hoje cedo, folhas crocantes.', price: 4.5, category: 'Verduras', image: '/images/alface.jpg' },
      { name: 'Tomate italiano (kg)', description: 'Ideal para molho e salada.', price: 9.9, category: 'Verduras', image: '/images/tomate.jpg' },
      { name: 'Ovos caipira dúzia', description: 'De galinhas soltas, gema bem amarela.', price: 16.9, category: 'Mercearia', image: '/images/ovos.jpg' },
      { name: 'Mel puro 500g', description: 'Mel silvestre de produtor local.', price: 29.9, category: 'Mercearia', image: '/images/mel.jpg' },
      { name: 'Cesta da semana', description: 'Mix de frutas e verduras da estação para a família.', price: 59.9, oldPrice: 74.9, category: 'Ofertas da semana', image: '/images/cesta.jpg', tag: 'Mais pedida' },
    ],
  },
  {
    slug: 'pet-modelo', name: 'Pet Modelo', segment: 'Pet shop',
    tagline: 'Tudo para o seu melhor amigo', cover: '/images/cover-pet.jpg',
    promo: 'Banho e tosa com hora marcada — consulte pelo WhatsApp',
    deliveryFee: 7, deliveryTime: 'Mesmo dia', minOrder: 40, freeDeliveryAbove: 250,
    whatsapp: '5516999999999', ownerName: 'Equipe Pet Modelo',
    email: 'loja@pet-modelo.balca.app.br', plan: 'Presença',
    address: 'Rua dos Animais, 45 — Jardim', hours: 'Seg a sáb, 8h às 18h', color: '#7c3aed',
    categories: ['Rações', 'Brinquedos', 'Higiene', 'Petiscos'],
    products: [
      { name: 'Ração premium cães 10kg', description: 'Frango e arroz, para cães adultos de porte médio.', price: 189.9, oldPrice: 219.9, category: 'Rações', image: '/images/racao-cao.jpg', tag: 'Oferta' },
      { name: 'Ração gatos castrados 3kg', description: 'Controle de peso e saúde urinária.', price: 119.9, category: 'Rações', image: '/images/racao-gato.jpg' },
      { name: 'Bolinha interativa', description: 'Borracha atóxica que quica e faz barulho.', price: 24.9, category: 'Brinquedos', image: '/images/bolinha.jpg' },
      { name: 'Arranhador de papelão', description: 'Com catnip, salva o seu sofá.', price: 39.9, category: 'Brinquedos', image: '/images/arranhador.jpg' },
      { name: 'Shampoo neutro 500ml', description: 'Para cães e gatos, pH balanceado.', price: 32.9, category: 'Higiene', image: '/images/shampoo.jpg' },
      { name: 'Areia higiênica 4kg', description: 'Forma torrão e controla odor.', price: 27.9, category: 'Higiene', image: '/images/areia.jpg' },
      { name: 'Petisco natural frango 200g', description: 'Sem corantes, assado lentamente.', price: 19.9, category: 'Petiscos', image: '/images/petisco.jpg', tag: 'Mais pedido' },
    ],
  },
];
