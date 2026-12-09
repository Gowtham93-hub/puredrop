import { useQuery } from '@tanstack/react-query';
import { Droplets, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { ProductCard } from '../components/common/ProductCard';
import { Button } from '../components/ui/button';
import { Card, Skeleton } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useDebounce } from '../hooks/useDebounce';
import { productService } from '../services/product.service';

const CATEGORIES = [
  { id: 'all', label: 'All Oils' },
  { id: 'groundnut', label: 'Groundnut Oil' },
  { id: 'coconut', label: 'Coconut Oil' },
  { id: 'castor', label: 'Castor Oil' },
  { id: 'sesame', label: 'Sesame Oil' },
];

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popularity');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== search) {
      setSearch(urlSearch);
    }
  }, [searchParams]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', debouncedSearch, category, maxPrice, sort, page],
    queryFn: () =>
      productService.list({
        search: debouncedSearch || undefined,
        category: category !== 'all' ? category : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort,
        page,
        limit: 8,
      }),
  });

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setMaxPrice('');
    setSort('popularity');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-[#596B36]">
          Traditional Oil Mill Catalogue
        </span>
        <h1 className="font-display text-4xl font-bold text-[#243B2A]">
          Explore Pure Cold-Pressed Oils
        </h1>
        <p className="text-sm text-[#76533A] max-w-2xl">
          Every bottle size from 250 ml to 5 litres is calculated dynamically from our current
          per-litre mill price.
        </p>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#76533A]/60 absolute left-3.5 top-3" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Groundnut, Coconut, Castor, Sesame..."
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#76533A]" />
              <select
                aria-label="Max price per litre"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-xl border border-[#D9CEBC] bg-white px-3 text-sm text-[#243B2A]"
              >
                <option value="">Any Price / Litre</option>
                <option value="250">Up to ₹250 / L</option>
                <option value="300">Up to ₹300 / L</option>
                <option value="400">Up to ₹400 / L</option>
                <option value="500">Up to ₹500 / L</option>
              </select>
            </div>

            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-[#D9CEBC] bg-white px-3 text-sm text-[#243B2A]"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {/* Oil Type Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-[#243B2A] text-[#FFF9F0]'
                  : 'bg-[#FFF9F0] text-[#243B2A] border border-[#E2D6C3] hover:border-[#596B36]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-4 space-y-4">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Card className="p-10 text-center space-y-3">
          <p className="text-sm text-[#76533A]">Failed to load products.</p>
          <Button variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : !data || data.products.length === 0 ? (
        <EmptyState
          icon={<Droplets className="h-6 w-6" />}
          title="No oils matched your filters"
          description="Try clearing your search or selecting a different oil category."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-6">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-sm font-medium text-[#76533A]">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
