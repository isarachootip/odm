"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Product } from "@/types";
import { buildCartItemKey } from "@/lib/campaign-pricing";

export interface CartItem extends Product {
    cartKey?: string;
    quantity: number;
    selectedOptions?: Record<string, string | string[]>;
    finalPrice?: number; // Price including add-ons
}

interface CartContextType {
    items: CartItem[];
    addItem: (product: Product, quantity?: number, options?: CartItem["selectedOptions"], priceOverride?: number) => void;
    removeItem: (productId: string) => void;
    updateQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    toggleCart: () => void;
    isCartOpen: boolean;
    cartCount: number;
    cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<CartItem[]>([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    // Load from LocalStorage on mount
    useEffect(() => {
        // eslint-disable-next-line
        setIsMounted(true);
        const savedCart = localStorage.getItem("cart");
        if (savedCart) {
            try {
                const parsed = JSON.parse(savedCart);
                if (Array.isArray(parsed)) {
                    setItems(parsed);
                } else {
                    console.error("Cart data is not an array", parsed);
                    setItems([]); // Reset if invalid
                }
            } catch (e) {
                console.error("Failed to parse cart", e);
                setItems([]);
            }
        }
    }, []);

    // Save to LocalStorage on change
    useEffect(() => {
        if (isMounted) {
            localStorage.setItem("cart", JSON.stringify(items));
        }
    }, [items, isMounted]);

    const addItem = (product: Product, quantity = 1, options?: CartItem["selectedOptions"], priceOverride?: number) => {
        setItems((currentItems) => {
            const cartKey = buildCartItemKey(product.id, options, product.promotionId);
            const existingItemIndex = currentItems.findIndex((item) => {
                const existingKey = item.cartKey || buildCartItemKey(item.id, item.selectedOptions, item.promotionId);
                return existingKey === cartKey;
            });

            const resolvedFinalPrice =
                priceOverride !== undefined
                    ? priceOverride
                    : product.salePrice !== undefined
                        ? Number(product.salePrice)
                        : Number(product.price);

            if (existingItemIndex > -1) {
                const newItems = [...currentItems];
                newItems[existingItemIndex] = {
                    ...newItems[existingItemIndex],
                    cartKey,
                    quantity: newItems[existingItemIndex].quantity + quantity,
                    price: Number(product.price),
                    salePrice: product.salePrice,
                    promotionId: product.promotionId,
                    promotionTitle: product.promotionTitle,
                    finalPrice: resolvedFinalPrice,
                };
                return newItems;
            }

            return [...currentItems, {
                ...product,
                cartKey,
                quantity,
                selectedOptions: options,
                price: Number(product.price),
                salePrice: product.salePrice,
                finalPrice: resolvedFinalPrice,
            }];
        });
        setIsCartOpen(true); // Open cart when adding
    };

    const removeItem = (itemKeyOrProductId: string) => {
        setItems((currentItems) =>
            currentItems.filter((item) => (item.cartKey || item.id) !== itemKeyOrProductId)
        );
    };

    const updateQuantity = (itemKeyOrProductId: string, quantity: number) => {
        if (quantity < 1) {
            removeItem(itemKeyOrProductId);
            return;
        }
        setItems((currentItems) =>
            currentItems.map((item) =>
                (item.cartKey || item.id) === itemKeyOrProductId ? { ...item, quantity } : item
            )
        );
    };

    const clearCart = () => setItems([]);

    const toggleCart = () => setIsCartOpen((prev) => !prev);

    const cartCount = items.reduce((total, item) => total + item.quantity, 0);

    const cartTotal = items.reduce((total, item) => {
        const price =
            item.finalPrice !== undefined
                ? item.finalPrice
                : item.salePrice !== undefined
                    ? Number(item.salePrice)
                    : Number(item.price);
        return total + (price * item.quantity);
    }, 0);

    return (
        <CartContext.Provider
            value={{
                items,
                addItem,
                removeItem,
                updateQuantity,
                clearCart,
                toggleCart,
                isCartOpen,
                cartCount,
                cartTotal,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error("useCart must be used within a CartProvider");
    }
    return context;
}
