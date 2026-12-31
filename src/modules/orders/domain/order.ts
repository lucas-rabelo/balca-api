export type Fulfillment = 'entrega' | 'retirada';
export type Payment = 'Pix' | 'Cartão na entrega' | 'Dinheiro';

export interface OrderItemAddon { id: string; name: string; priceCents: number; }
export interface OrderItem {
  id: string; orderId: string; productId: string; productName: string;
  unitPriceCents: number; quantity: number; note: string | null;
  addons: OrderItemAddon[]; lineTotalCents: number;
}
export interface Order {
  id: string; storeId: string; customerName: string; customerPhone: string | null;
  fulfillment: Fulfillment; address: string | null; payment: Payment;
  changeForCents: number | null;
  subtotalCents: number; deliveryFeeCents: number; totalCents: number;
  status: string; items: OrderItem[]; createdAt: Date; updatedAt: Date;
}
export type CreateOrderInput = Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'items'> & {
  items: Array<Omit<OrderItem, 'id' | 'orderId'>>;
};
export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');
export interface OrderRepository {
  create(input: CreateOrderInput): Promise<Order>;
  findById(id: string): Promise<Order | null>;
}
