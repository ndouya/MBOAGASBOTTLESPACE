'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import ShoppingCart from './ShoppingCart'
import { 
  ShoppingCart as CartIcon, 
  Package, 
  Plus, 
  Minus,
  Star,
  Clock,
  MapPin
} from 'lucide-react'

interface Brand {
  id: string
  name: string
  logo?: string
  description?: string
}

interface Product {
  id: string
  brandId: string
  name: string
  size: number
  type: string
  priceFull: number
  priceEmpty: number
  description?: string
  image?: string
  brand: Brand
}

interface CartItem {
  product: Product
  quantity: number
  isExchange: boolean
  unitPrice: number
  totalPrice: number
}

export default function ProductCatalog() {
  const [products, setProducts] = useState<Product[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedBrand, setSelectedBrand] = useState<string>('all')
  const [selectedSize, setSelectedSize] = useState<string>('all')
  const [isCartOpen, setIsCartOpen] = useState(false)

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('mboagas_cart')
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart))
      } catch (error) {
        console.error('Error loading cart:', error)
      }
    }
  }, [])

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem('mboagas_cart', JSON.stringify(cart))
    }
  }, [cart])

  useEffect(() => {
    fetchBrands()
    fetchProducts()
  }, [])

  const fetchBrands = async () => {
    try {
      const response = await fetch('/api/brands')
      const data = await response.json()
      setBrands(data)
    } catch (error) {
      console.error('Error fetching brands:', error)
    }
  }

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products')
      const data = await response.json()
      setProducts(data)
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(product => {
    const brandMatch = selectedBrand === 'all' || product.brandId === selectedBrand
    const sizeMatch = selectedSize === 'all' || product.size.toString() === selectedSize
    return brandMatch && sizeMatch
  })

  const uniqueSizes = Array.from(new Set(products.map(p => p.size))).sort((a, b) => a - b)

  const addToCart = (product: Product, isExchange: boolean = false) => {
    setCart(prevCart => {
      const unitPrice = isExchange ? product.priceEmpty : product.priceFull
      const existingItem = prevCart.find(
        item => item.product.id === product.id && item.isExchange === isExchange
      )
      
      if (existingItem) {
        const newQuantity = existingItem.quantity + 1
        return prevCart.map(item =>
          item.product.id === product.id && item.isExchange === isExchange
            ? { 
                ...item, 
                quantity: newQuantity,
                totalPrice: unitPrice * newQuantity
              }
            : item
        )
      }
      
      return [...prevCart, { 
        product, 
        quantity: 1, 
        isExchange,
        unitPrice,
        totalPrice: unitPrice
      }]
    })
  }

  const updateQuantity = (productId: string, isExchange: boolean, change: number) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.product.id === productId && item.isExchange === isExchange) {
          const newQuantity = item.quantity + change
          if (newQuantity > 0) {
            return { 
              ...item, 
              quantity: newQuantity,
              totalPrice: item.unitPrice * newQuantity
            }
          }
          return null
        }
        return item
      }).filter(Boolean) as CartItem[]
    })
  }

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + item.totalPrice, 0)
  }

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gas Bottles</h1>
          <p className="text-gray-600 mt-2">Choose from authentic Cameroon gas brands</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <div className="text-sm text-gray-600">Cart Items</div>
            <div className="text-xl font-bold">{getTotalItems()}</div>
          </div>
          <Button 
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => setIsCartOpen(true)}
          >
            <CartIcon className="mr-2 h-5 w-5" />
            View Cart ({getTotalPrice().toLocaleString()} FCFA)
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Filter by Brand</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedBrand === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedBrand('all')}
              >
                All Brands
              </Button>
              {brands.map((brand) => (
                <Button
                  key={brand.id}
                  variant={selectedBrand === brand.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedBrand(brand.id)}
                >
                  {brand.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Filter by Size</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedSize === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSize('all')}
              >
                All Sizes
              </Button>
              {uniqueSizes.map((size) => (
                <Button
                  key={size}
                  variant={selectedSize === size.toString() ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedSize(size.toString())}
                >
                  {size}kg
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-4 text-sm text-gray-600">
        Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {filteredProducts.map((product) => (
          <Card key={product.id} className="hover:shadow-lg transition-shadow overflow-hidden">
            <CardHeader className="text-center pb-2">
              {/* Brand Logo (Small) */}
              {product.brand.logo && (
                <div className="flex justify-center mb-2">
                  <img 
                    src={product.brand.logo} 
                    alt={product.brand.name}
                    className="h-12 w-12 object-contain rounded-full border-2 border-gray-200"
                  />
                </div>
              )}
              
              {/* Product Image (Larger - same as brand image) */}
              {product.image && (
                <div className="flex justify-center mb-4">
                  <img 
                    src={product.image} 
                    alt={product.name}
                    className="h-40 w-40 object-cover rounded-lg shadow-md"
                  />
                </div>
              )}
              
              <Badge className="mb-2" variant="outline">{product.brand.name}</Badge>
              <CardTitle className="text-lg">{product.size}kg Gas Bottle</CardTitle>
              <CardDescription className="text-xs">{product.description}</CardDescription>
              {product.size === 6 && (
                <Badge className="bg-orange-500 mt-2">Most Popular</Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600 text-center">
                {product.description}
              </p>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                  <span className="text-sm font-medium">Full Bottle:</span>
                  <span className="font-bold text-green-600">
                    {product.priceFull.toLocaleString()} FCFA
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-blue-50 rounded">
                  <span className="text-sm font-medium">Empty Exchange:</span>
                  <span className="font-bold text-blue-600">
                    {product.priceEmpty.toLocaleString()} FCFA
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button 
                  onClick={() => addToCart(product, false)}
                  className="bg-green-600 hover:bg-green-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Full
                </Button>
                <Button 
                  onClick={() => addToCart(product, true)}
                  variant="outline"
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Exchange
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Cart Summary */}
      {cart.length > 0 && (
        <Card className="sticky bottom-0">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Shopping Cart</span>
              <span className="text-blue-600">
                {getTotalPrice().toLocaleString()} FCFA
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {cart.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                  <div className="flex-1">
                    <div className="font-medium">{item.product.name} ({item.product.size}kg)</div>
                    <div className="text-sm text-gray-600">
                      {item.isExchange ? 'Empty Exchange' : 'Full Bottle'} - 
                      {(item.isExchange ? item.product.priceEmpty : item.product.priceFull).toLocaleString()} FCFA
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      onClick={() => updateQuantity(item.product.id, item.isExchange, -1)}
                      variant="outline"
                      size="sm"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <Button
                      onClick={() => updateQuantity(item.product.id, item.isExchange, 1)}
                      variant="outline"
                      size="sm"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700">
              Proceed to Checkout
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Shopping Cart Modal */}
      <ShoppingCart 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
      />
    </div>
  )
}