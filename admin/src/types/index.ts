export interface Product {
    id: string;
    name: string;
    nameTh?: string | null;
    description?: string;
    price: number;
    salePrice?: number; // Optional promotion price
    promotionId?: string;
    promotionTitle?: string;
    promotionStatus?: "ACTIVE" | "SCHEDULED";
    images: string[];
    specifications?: any;
    category: string;
    isNew?: boolean;
    inStock: boolean;
    rating?: number;
    reviews?: number;
    availableDays?: number[];
}
