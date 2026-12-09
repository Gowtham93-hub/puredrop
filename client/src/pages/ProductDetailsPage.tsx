import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductCard } from '../components/common/ProductCard';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, Skeleton } from '../components/ui/card';
import { Input, Textarea } from '../components/ui/input';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { getErrorMessage } from '../services/api';
import { productService } from '../services/product.service';
import { BottleSize } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import { calculateBottlePrice, getBottleVolumeLitres } from '../utils/pricing';

export function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => productService.getBySlug(slug!),
    enabled: Boolean(slug),
  });

  const product = data?.product;
  const [selectedSize, setSelectedSize] = useState<BottleSize>('1 litre');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  useEffect(() => {
    if (product && product.availableSizes.length > 0) {
      setSelectedSize(
        product.availableSizes.includes('1 litre') ? '1 litre' : product.availableSizes[0]
      );
      setActiveImage(0);
    }
  }, [product?.id]);

  const reviewMutation = useMutation({
    mutationFn: (payload: { rating: number; title: string; comment: string }) =>
      productService.addReview(product!.id, payload),
    onSuccess: () => {
      toast.success('Review submitted!');
      setReviewForm({ rating: 5, title: '', comment: '' });
      queryClient.invalidateQueries({ queryKey: ['product', slug] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Skeleton className="aspect-square w-full rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#243B2A]">Product Not Found</h1>
        <p className="text-sm text-[#76533A]">
          The oil you are looking for may have been moved or is unavailable.
        </p>
        <Link to="/shop">
          <Button>Back to Shop</Button>
        </Link>
      </div>
    );
  }

  const sizePrice = calculateBottlePrice(product.pricePerLitre, selectedSize);
  const litresNeeded = getBottleVolumeLitres(selectedSize) * quantity;
  const inStockForSelection = product.stockLitres >= litresNeeded;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to leave a review.');
      return;
    }
    reviewMutation.mutate(reviewForm);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-16">
      <div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#76533A] hover:text-[#243B2A] mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalogue
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-[#F4ECE0] border border-[#EAE0D0] shadow-sm">
              <img
                src={product.images[activeImage] || '/images/groundnut-oil.jpg'}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`h-20 w-20 rounded-xl overflow-hidden border-2 cursor-pointer ${
                      activeImage === i ? 'border-[#596B36]' : 'border-transparent'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Purchase Controls */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <Badge variant="gold" className="uppercase tracking-wider">
                  {product.category}
                </Badge>
                {product.stockLitres >= 0.25 ? (
                  <Badge variant="success">
                    In Stock ({product.stockLitres.toFixed(1)} L available)
                  </Badge>
                ) : (
                  <Badge variant="danger">Out of Stock</Badge>
                )}
                {product.reviewCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#76533A]">
                    <Star className="h-3.5 w-3.5 fill-[#D5A449] text-[#D5A449]" />
                    {product.averageRating} ({product.reviewCount} reviews)
                  </span>
                )}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#243B2A]">
                {product.name}
              </h1>

              <p className="text-sm font-semibold text-[#596B36]">
                Base Mill Rate: {formatCurrency(product.pricePerLitre)} per litre
              </p>
            </div>

            <p className="text-base text-[#243B2A]/85 leading-relaxed">{product.description}</p>

            {/* Bottle Sizes */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#76533A] block">
                Select Bottle Size
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {product.bottlePrices.map((bp) => {
                  const active = bp.size === selectedSize;
                  return (
                    <button
                      key={bp.size}
                      type="button"
                      onClick={() => setSelectedSize(bp.size)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#243B2A] text-[#FFF9F0] border-[#243B2A] shadow-sm'
                          : 'bg-white text-[#243B2A] border-[#E2D6C3] hover:border-[#596B36]'
                      }`}
                    >
                      <span className="block text-xs font-medium opacity-80">{bp.size}</span>
                      <span className="block text-base font-bold mt-0.5">
                        {formatCurrency(bp.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price & Quantity */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-[#EAE0D0]">
              <div>
                <span className="text-xs text-[#76533A] block">
                  Total for {quantity} × {selectedSize}
                </span>
                <span className="text-3xl font-bold text-[#243B2A]">
                  {formatCurrency(sizePrice * quantity)}
                </span>
              </div>

              <div className="flex items-center rounded-xl border border-[#E2D6C3] bg-[#FFF9F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#243B2A] cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-9 text-center font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="p-2.5 text-[#243B2A] cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                size="lg"
                disabled={!inStockForSelection}
                onClick={() => addToCart(product, selectedSize, quantity)}
              >
                <ShoppingBag className="h-4 w-4" />
                {inStockForSelection ? 'Add to Cart' : 'Insufficient Stock'}
              </Button>
              <Button
                size="lg"
                variant="gold"
                disabled={!inStockForSelection}
                onClick={() =>
                  navigate(
                    `/checkout?buyNow=1&productId=${product.id}&size=${encodeURIComponent(
                      selectedSize
                    )}&qty=${quantity}`
                  )
                }
              >
                <Zap className="h-4 w-4" />
                Buy Now
              </Button>
            </div>

            {/* Verified Mill Information */}
            <div className="grid grid-cols-1 gap-3 pt-2">
              <Card className="p-4 flex items-start gap-3 bg-white/80">
                <Droplets className="h-5 w-5 text-[#596B36] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#243B2A]">Extraction Method</h3>
                  <p className="text-xs text-[#76533A] mt-0.5 leading-relaxed">
                    {product.extractionMethod}
                  </p>
                </div>
              </Card>
              <Card className="p-4 flex items-start gap-3 bg-white/80">
                <Package className="h-5 w-5 text-[#596B36] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#243B2A]">Storage Instructions</h3>
                  <p className="text-xs text-[#76533A] mt-0.5 leading-relaxed">
                    {product.storageInstructions}
                  </p>
                </div>
              </Card>
              <Card className="p-4 flex items-start gap-3 bg-white/80">
                <Truck className="h-5 w-5 text-[#596B36] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#243B2A]">Delivery Information</h3>
                  <p className="text-xs text-[#76533A] mt-0.5 leading-relaxed">
                    {product.deliveryInfo}
                  </p>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="pt-8 border-t border-[#EAE0D0] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-3xl font-bold text-[#243B2A]">Customer Reviews</h2>
          {data.reviews.length === 0 ? (
            <Card className="p-6 text-sm text-[#76533A]">
              No reviews yet. Be the first to share your experience with {product.name}.
            </Card>
          ) : (
            <div className="space-y-4">
              {data.reviews.map((rev) => (
                <Card key={rev._id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#243B2A]">{rev.userName}</span>
                      {rev.isVerifiedPurchase && (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-[#76533A]">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex gap-0.5 text-[#D5A449]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= rev.rating ? 'fill-[#D5A449]' : 'text-[#D5C8B5]'
                        }`}
                      />
                    ))}
                  </div>
                  <h4 className="font-bold text-sm text-[#243B2A]">{rev.title}</h4>
                  <p className="text-sm text-[#76533A]">{rev.comment}</p>
                </Card>
              ))}
            </div>
          )}
        </div>

        <Card className="lg:col-span-5 p-6 h-fit space-y-4">
          <h3 className="font-display text-2xl font-bold text-[#243B2A]">Write a Review</h3>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#243B2A]">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        n <= reviewForm.rating
                          ? 'fill-[#D5A449] text-[#D5A449]'
                          : 'text-[#D5C8B5]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#243B2A]">Title</label>
              <Input
                required
                value={reviewForm.title}
                onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                placeholder="Great aroma and purity"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#243B2A]">Review</label>
              <Textarea
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share how you use this oil at home..."
              />
            </div>
            <Button type="submit" disabled={reviewMutation.isPending} className="w-full">
              {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
            </Button>
          </form>
        </Card>
      </section>

      {/* Related Products */}
      {data.relatedProducts.length > 0 && (
        <section className="pt-8 border-t border-[#EAE0D0] space-y-6">
          <h2 className="font-display text-3xl font-bold text-[#243B2A]">
            More From Our Oil Mill
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
