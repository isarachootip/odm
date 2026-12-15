"use client";

import { useCart } from "@/context/CartContext";
import { useShopStatus } from "@/context/ShopStatusContext";
import { Button } from "@/components/ui/button";
import { X, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect } from "react";

export function CartSheet() {
    const { isCartOpen, toggleCart, items, removeItem, updateQuantity, cartTotal } = useCart();
    const { availability } = useShopStatus();

    // Prevent body scroll when cart is open
    useEffect(() => {
        if (isCartOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => { document.body.style.overflow = "unset"; };
    }, [isCartOpen]);

    return (
        <AnimatePresence>
            {isCartOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={toggleCart}
                        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
                    />

                    {/* Drawer */}
                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col bg-background shadow-xl sm:max-w-md"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b px-4 py-4">
                            <h2 className="text-lg font-semibold flex items-center gap-2">
                                <ShoppingBag className="h-5 w-5" /> Shopping Cart
                            </h2>
                            <Button variant="ghost" size="icon" onClick={toggleCart}>
                                <X className="h-5 w-5" />
                            </Button>
                        </div>

                        {/* Items List */}
                        <div className="flex-1 overflow-y-auto px-4 py-4">
                            {items.length === 0 ? (
                                <div className="flex h-full flex-col items-center justify-center space-y-4 text-center">
                                    <div className="rounded-full bg-muted p-6">
                                        <ShoppingBag className="h-10 w-10 text-muted-foreground" />
                                    </div>
                                    <div className="space-y-1">
                                        <p className="font-semibold">Your cart is empty</p>
                                        <p className="text-sm text-muted-foreground">Looks like you haven&apos;t added anything yet.</p>
                                    </div>
                                    <Button variant="outline" onClick={toggleCart}>
                                        Continue Shopping
                                    </Button>
                                </div>
                            ) : (
                                <ul className="space-y-4">
                                    {items.map((item, idx) => {
                                        const itemKey = item.cartKey || item.id;
                                        const unitPrice =
                                            item.finalPrice !== undefined
                                                ? item.finalPrice
                                                : item.salePrice !== undefined
                                                    ? Number(item.salePrice)
                                                    : Number(item.price);
                                        const regularPrice = Number(item.price);
                                        const isDiscounted = item.salePrice !== undefined && Number(item.salePrice) < regularPrice;
                                        const regularLineTotal = (regularPrice + (unitPrice - Number(item.salePrice ?? regularPrice))) * item.quantity;

                                        return (
                                        <li key={`${itemKey}-${idx}`} className="flex gap-4">
                                            {/* Image */}
                                            <div className="relative h-20 w-20 flex-none overflow-hidden rounded-md border bg-gray-100">
                                                <Image
                                                    src={item.images[0]}
                                                    alt={item.name}
                                                    fill
                                                    className="object-cover"
                                                />
                                            </div>

                                            {/* Details */}
                                            <div className="flex flex-1 flex-col justify-between">
                                                <div className="flex justify-between gap-2">
                                                    <div>
                                                        <h3 className="text-sm font-medium line-clamp-1">{item.name}</h3>
                                                        <p className="text-xs text-muted-foreground">{(item as any).Category?.name || item.category}</p>
                                                        {item.promotionTitle && isDiscounted && (
                                                            <span className="mt-1 inline-block rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-800">
                                                                โปร: {item.promotionTitle}
                                                            </span>
                                                        )}
                                                        {/* Custom Options Display */}
                                                        {item.selectedOptions && (
                                                            <div className="mt-1 text-xs text-gray-500 space-y-0.5">
                                                                {Object.entries(item.selectedOptions).map(([key, value]) => (
                                                                    <div key={key} className="flex gap-1">
                                                                        <span className="font-medium text-gray-600">{key}:</span>
                                                                        <span>{Array.isArray(value) ? value.join(", ") : value}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <button onClick={() => removeItem(itemKey)} className="text-muted-foreground hover:text-red-500">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>

                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center rounded-md border bg-background">
                                                        <button
                                                            onClick={() => updateQuantity(itemKey, item.quantity - 1)}
                                                            className="p-1 hover:bg-muted"
                                                        >
                                                            <Minus className="h-3 w-3" />
                                                        </button>
                                                        <span className="px-2 text-xs font-medium w-8 text-center">{item.quantity}</span>
                                                        <button
                                                            onClick={() => updateQuantity(itemKey, item.quantity + 1)}
                                                            className="p-1 hover:bg-muted"
                                                        >
                                                            <Plus className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                    <div className="flex items-baseline gap-1.5 text-sm font-bold">
                                                        {isDiscounted && regularLineTotal > unitPrice * item.quantity && (
                                                            <span className="text-xs font-normal text-muted-foreground line-through">
                                                                ฿{regularLineTotal.toLocaleString()}
                                                            </span>
                                                        )}
                                                        <span className={isDiscounted ? "text-red-600" : undefined}>
                                                            ฿{(unitPrice * item.quantity).toLocaleString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>

                        {/* Footer */}
                        {items.length > 0 && (
                            <div className="border-t bg-muted/20 px-4 py-6 space-y-4">
                                <div className="flex justify-between text-base font-medium">
                                    <span>Subtotal</span>
                                    <span>฿{cartTotal.toLocaleString()}</span>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Shipping and taxes calculated at checkout.
                                </p>
                                {!availability.canOrder && (
                                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 whitespace-pre-line">
                                        <p className="font-semibold">{availability.title}</p>
                                        {availability.message && <p className="mt-0.5">{availability.message}</p>}
                                    </div>
                                )}
                                <div className="grid gap-2">
                                    {availability.canOrder ? (
                                        <Button className="w-full text-lg" size="lg" onClick={toggleCart}>
                                            <Link href="/checkout" className="w-full h-full flex items-center justify-center">Checkout</Link>
                                        </Button>
                                    ) : (
                                        <Button className="w-full text-base" size="lg" disabled>
                                            {availability.title || "งดรับออเดอร์ชั่วคราว"}
                                        </Button>
                                    )}
                                    <Button variant="outline" className="w-full" onClick={toggleCart}>
                                        <Link href="/products" className="w-full h-full flex items-center justify-center">Continue Shopping</Link>
                                    </Button>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
