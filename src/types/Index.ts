export interface StoreProfile {
  id: string;
  email: string;
  store_name?: string;
  is_open?: boolean;
  slug: string;
  rating?: number;
  reviews_count?: number;
  delivery_time?: string;
}

export interface MenuItem { 
  id: string; 
  name: string; 
  description: string; 
  price: number; 
  category: string; 
  image: string; 
  user_id?: string; 
  is_visible?: boolean; 
}

export interface CartItem extends MenuItem { 
  quantity: number; 
  observation?: string; 
}

export interface Order { 
  id: number; 
  items: any[]; 
  total: number; 
  status: string; 
  created_at: string; 
  store_slug?: string; 
  delivery_fee?: number; 
  delivery_type?: string; 
  prep_time?: number; 
  chat_history?: { sender: 'client' | 'store', text: string, time: string }[]; 
  user_id?: string; 
  customer_name?: string; 
}

export interface Review {
  id: number;
  order_id: number;
  store_user_id: string;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}
