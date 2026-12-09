import { Eye, Minus, Plus, ShoppingBag, Zap } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../contexts/CartContext';
import { BottleSize, Product } from '../../types';
import { formatCurrency } from '../../utils/format';
import { calculateBottlePrice, getBottleVolumeLitres } from '../../utils/pricing';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const defaultSize: BottleSize = product.availableSizes.includes('1 litre')
    ? '1 litre'
    : product.availableSizes[0] || '1 litre';

  const [selectedSize, setSelectedSize] = useState<BottleSize>(defaultSize);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  const bottlePrice = calculateBottlePrice(product.pricePerLitre, selectedSize);
  const totalLitresNeeded = getBottleVolumeLitres(selectedSize) * quantity;
  const isSizeInStock = product.stockLitres >= totalLitresNeeded;

  const handleAddToCart = async () => {
    setIsAdding(true);
    try {
      await addToCart(product, selectedSize, quantity);
    } finally {
      setIsAdding(false);
    }
  };

  const handleBuyNow = () => {
    navigate(
      `/checkout?buyNow=1&productId=${product.id}&size=${encodeURIComponent(
        selectedSize
      )}&qty=${quantity}`
    );
  };

  return (
    <Card className="group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_-8px_rgba(36,59,42,0.14)]">
      <Link
        to={`/products/${product.slug}`}
        className="relative aspect-[4/3] overflow-hidden bg-[#F4ECE0]"
      >
        <img
          src={product.images[0] || '/images/groundnut-oil.jpg'}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge variant="forest" className="shadow-sm">
            {formatCurrency(product.pricePerLitre)} / Litre
          </Badge>
        </div>
        <div className="absolute top-3 right-3">
          {product.stockLitres >= 0.25 ? (
            product.stockLitres <= product.lowStockThresholdLitres ? (
              <Badge variant="warning">Limited Batch</Badge>
            ) : (
              <Badge variant="success">In Stock</Badge>
            )
          ) : (
            <Badge variant="danger">Out of Stock</Badge>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5 space-y-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link to={`/products/${product.slug}`} className="hover:text-[#596B36]">
              <h3 className="font-display text-2xl font-bold text-[#243B2A] leading-tight">
                {product.name}
              </h3>
            </Link>
            <Link
              to={`/products/${product.slug}`}
              className="text-xs font-medium text-[#76533A] hover:text-[#596B36] inline-flex items-center gap-1 shrink-0 mt-1"
            >
              <Eye className="h-3.5 w-3.5" />
              Details
            </Link>
          </div>
          <p className="mt-1.5 text-sm text-[#76533A] line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        {/* Bottle Size Selector */}
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#76533A] mb-2">
            Select Bottle Size
          </span>
          <div className="flex flex-wrap gap-1.5">
            {product.availableSizes.map((size) => {
              const active = size === selectedSize;
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#243B2A] text-[#FFF9F0] shadow-sm'
                      : 'bg-[#FFF9F0] text-[#243B2A] border border-[#E2D6C3] hover:border-[#596B36]'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Price & Quantity */}
        <div className="flex items-center justify-between pt-2 border-t border-[#F0E7D8]">
          <div>
            <span className="text-xs text-[#76533A] block">Price ({selectedSize})</span>
            <span className="text-2xl font-bold text-[#243B2A]">
              {formatCurrency(bottlePrice * quantity)}
            </span>
            {quantity > 1 && (
              <span className="text-xs text-[#76533A] ml-1.5">
                ({formatCurrency(bottlePrice)} each)
              </span>
            )}
          </div>

          <div className="flex items-center rounded-xl border border-[#E2D6C3] bg-[#FFF9F0]">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-2 text-[#243B2A] hover:text-[#596B36] cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-7 text-center text-sm font-semibold">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="p-2 text-[#243B2A] hover:text-[#596B36] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1 mt-auto">
          <Button
            type="button"
            variant="default"
            disabled={!isSizeInStock || isAdding}
            onClick={handleAddToCart}
            className="w-full"
          >
            <ShoppingBag className="h-4 w-4" />
            {isSizeInStock ? 'Add to Cart' : 'Unavailable'}
          </Button>
          <Button
            type="button"
            variant="gold"
            disabled={!isSizeInStock}
            onClick={handleBuyNow}
            className="w-full"
          >
            <Zap className="h-4 w-4" />
            Buy Now
          </Button>
        </div>
      </div>
    </Card>
  );
}
